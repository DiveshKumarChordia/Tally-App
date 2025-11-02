from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timedelta
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class SaleCreate(BaseModel):
    category: str
    price: float
    quantity: int = 1
    attributes: List[str] = []
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None

class Sale(BaseModel):
    id: str
    category: str
    price: float
    quantity: int
    attributes: List[str]
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    timestamp: datetime
    total_amount: float

class DashboardStats(BaseModel):
    total_revenue: float
    total_items: int
    comparison_percentage: float
    top_categories: List[dict]

class CategorySales(BaseModel):
    category: str
    units: int
    revenue: float

# Routes
@api_router.get("/")
async def root():
    return {"message": "Store Tally & Analytics API"}

@api_router.post("/sales", response_model=Sale)
async def create_sale(sale: SaleCreate):
    """Create a new sale entry"""
    try:
        sale_dict = sale.dict()
        sale_dict['timestamp'] = datetime.utcnow()
        sale_dict['total_amount'] = sale.price * sale.quantity
        
        result = await db.sales.insert_one(sale_dict)
        
        # Return the created sale
        created_sale = await db.sales.find_one({"_id": result.inserted_id})
        created_sale['id'] = str(created_sale['_id'])
        del created_sale['_id']
        
        return Sale(**created_sale)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/sales", response_model=List[Sale])
async def get_sales(limit: int = 100, skip: int = 0):
    """Get all sales with pagination"""
    try:
        cursor = db.sales.find().sort("timestamp", -1).skip(skip).limit(limit)
        sales = await cursor.to_list(length=limit)
        
        result = []
        for sale in sales:
            sale['id'] = str(sale['_id'])
            del sale['_id']
            result.append(Sale(**sale))
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(period: str = "today"):
    """Get dashboard statistics for a specific period"""
    try:
        now = datetime.utcnow()
        
        # Calculate date range based on period
        if period == "today":
            start_date = datetime(now.year, now.month, now.day)
            compare_start = start_date - timedelta(days=1)
            compare_end = start_date
        elif period == "week":
            start_date = now - timedelta(days=now.weekday())
            start_date = datetime(start_date.year, start_date.month, start_date.day)
            compare_start = start_date - timedelta(days=7)
            compare_end = start_date
        elif period == "month":
            start_date = datetime(now.year, now.month, 1)
            # Previous month
            if now.month == 1:
                compare_start = datetime(now.year - 1, 12, 1)
                compare_end = datetime(now.year, 1, 1)
            else:
                compare_start = datetime(now.year, now.month - 1, 1)
                compare_end = datetime(now.year, now.month, 1)
        else:
            start_date = datetime(now.year, now.month, now.day)
            compare_start = start_date - timedelta(days=1)
            compare_end = start_date
        
        # Current period stats
        current_sales = await db.sales.find({"timestamp": {"$gte": start_date}}).to_list(None)
        total_revenue = sum(sale['total_amount'] for sale in current_sales)
        total_items = sum(sale['quantity'] for sale in current_sales)
        
        # Comparison period stats
        compare_sales = await db.sales.find({
            "timestamp": {"$gte": compare_start, "$lt": compare_end}
        }).to_list(None)
        compare_revenue = sum(sale['total_amount'] for sale in compare_sales)
        
        # Calculate percentage change
        if compare_revenue > 0:
            comparison_percentage = ((total_revenue - compare_revenue) / compare_revenue) * 100
        else:
            comparison_percentage = 100 if total_revenue > 0 else 0
        
        # Top categories
        category_stats = {}
        for sale in current_sales:
            cat = sale['category']
            if cat not in category_stats:
                category_stats[cat] = {'units': 0, 'revenue': 0}
            category_stats[cat]['units'] += sale['quantity']
            category_stats[cat]['revenue'] += sale['total_amount']
        
        top_categories = [
            {'category': cat, 'units': stats['units'], 'revenue': stats['revenue']}
            for cat, stats in category_stats.items()
        ]
        top_categories.sort(key=lambda x: x['revenue'], reverse=True)
        
        return {
            "total_revenue": round(total_revenue, 2),
            "total_items": total_items,
            "comparison_percentage": round(comparison_percentage, 2),
            "top_categories": top_categories[:5]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reports/category-wise")
async def get_category_report(start_date: Optional[str] = None, end_date: Optional[str] = None):
    """Get category-wise sales report"""
    try:
        query = {}
        if start_date and end_date:
            query['timestamp'] = {
                "$gte": datetime.fromisoformat(start_date),
                "$lte": datetime.fromisoformat(end_date)
            }
        
        sales = await db.sales.find(query).to_list(None)
        
        category_stats = {}
        for sale in sales:
            cat = sale['category']
            if cat not in category_stats:
                category_stats[cat] = {'units': 0, 'revenue': 0}
            category_stats[cat]['units'] += sale['quantity']
            category_stats[cat]['revenue'] += sale['total_amount']
        
        result = [
            {'category': cat, 'units': stats['units'], 'revenue': round(stats['revenue'], 2)}
            for cat, stats in category_stats.items()
        ]
        result.sort(key=lambda x: x['revenue'], reverse=True)
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reports/price-range")
async def get_price_range_report():
    """Get sales by price range"""
    try:
        sales = await db.sales.find().to_list(None)
        
        ranges = {
            "0-500": 0,
            "501-1500": 0,
            "1501-3000": 0,
            "3000+": 0
        }
        
        for sale in sales:
            price = sale['price']
            if price <= 500:
                ranges["0-500"] += sale['quantity']
            elif price <= 1500:
                ranges["501-1500"] += sale['quantity']
            elif price <= 3000:
                ranges["1501-3000"] += sale['quantity']
            else:
                ranges["3000+"] += sale['quantity']
        
        return [
            {'range': range_name, 'count': count}
            for range_name, count in ranges.items()
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/customers")
async def get_customers():
    """Get all customers with their total purchases"""
    try:
        sales = await db.sales.find({"customer_name": {"$ne": None}}).to_list(None)
        
        customer_stats = {}
        for sale in sales:
            name = sale.get('customer_name')
            if name:
                if name not in customer_stats:
                    customer_stats[name] = {
                        'name': name,
                        'phone': sale.get('customer_phone', ''),
                        'total_purchases': 0,
                        'total_spent': 0
                    }
                customer_stats[name]['total_purchases'] += sale['quantity']
                customer_stats[name]['total_spent'] += sale['total_amount']
        
        result = list(customer_stats.values())
        result.sort(key=lambda x: x['total_spent'], reverse=True)
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/sales/{sale_id}")
async def delete_sale(sale_id: str):
    """Delete a sale entry"""
    try:
        result = await db.sales.delete_one({"_id": ObjectId(sale_id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Sale not found")
        return {"message": "Sale deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()