#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, List

class StoreAnalyticsAPITester:
    def __init__(self, base_url="https://438ab4e1-eb11-4ff2-992b-540ddac29137.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Dict = None, params: Dict = None) -> tuple[bool, Any]:
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            response_data = None
            
            if response.headers.get('content-type', '').startswith('application/json'):
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                except:
                    response_data = response.text
                    print(f"   Response: {response_data[:200]}...")
            else:
                response_data = response.text
                print(f"   Response: {response_data[:200]}...")

            if success:
                self.log_test(name, True, response_data=response_data)
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}", response_data)

            return success, response_data

        except Exception as e:
            error_msg = f"Request failed: {str(e)}"
            print(f"   Error: {error_msg}")
            self.log_test(name, False, error_msg)
            return False, None

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "api/", 200)

    def test_create_sale(self) -> str:
        """Test creating a new sale"""
        sale_data = {
            "category": "Test Item",
            "price": 999.99,
            "quantity": 2,
            "attributes": ["Red", "Cotton", "Designer"],
            "customer_name": "Test Customer",
            "customer_phone": "9876543210"
        }
        
        success, response = self.run_test("Create Sale", "POST", "api/sales", 200, data=sale_data)
        
        if success and response and 'id' in response:
            print(f"   Created sale ID: {response['id']}")
            return response['id']
        return None

    def test_get_sales(self):
        """Test getting sales list"""
        return self.run_test("Get Sales List", "GET", "api/sales", 200)

    def test_get_sales_with_pagination(self):
        """Test sales list with pagination"""
        params = {"limit": 2, "skip": 0}
        return self.run_test("Get Sales with Pagination", "GET", "api/sales", 200, params=params)

    def test_dashboard_stats_today(self):
        """Test dashboard stats for today"""
        params = {"period": "today"}
        return self.run_test("Dashboard Stats - Today", "GET", "api/dashboard/stats", 200, params=params)

    def test_dashboard_stats_week(self):
        """Test dashboard stats for week"""
        params = {"period": "week"}
        return self.run_test("Dashboard Stats - Week", "GET", "api/dashboard/stats", 200, params=params)

    def test_dashboard_stats_month(self):
        """Test dashboard stats for month"""
        params = {"period": "month"}
        return self.run_test("Dashboard Stats - Month", "GET", "api/dashboard/stats", 200, params=params)

    def test_category_report(self):
        """Test category-wise report"""
        return self.run_test("Category Report", "GET", "api/reports/category-wise", 200)

    def test_price_range_report(self):
        """Test price range report"""
        return self.run_test("Price Range Report", "GET", "api/reports/price-range", 200)

    def test_customers_list(self):
        """Test customers list"""
        return self.run_test("Customers List", "GET", "api/customers", 200)

    def test_delete_sale(self, sale_id: str):
        """Test deleting a sale"""
        if not sale_id:
            self.log_test("Delete Sale", False, "No sale ID provided")
            return False, None
        
        return self.run_test("Delete Sale", "DELETE", f"api/sales/{sale_id}", 200)

    def test_invalid_endpoints(self):
        """Test invalid endpoints return proper errors"""
        # Test non-existent endpoint
        self.run_test("Invalid Endpoint", "GET", "api/nonexistent", 404)
        
        # Test invalid sale ID for deletion
        self.run_test("Delete Invalid Sale", "DELETE", "api/sales/invalid_id", 500)

    def validate_response_structure(self):
        """Validate response structures match expected schemas"""
        print("\n📋 Validating Response Structures...")
        
        # Test dashboard stats structure
        success, response = self.run_test("Dashboard Stats Structure", "GET", "api/dashboard/stats", 200, params={"period": "today"})
        if success and response:
            required_fields = ['total_revenue', 'total_items', 'comparison_percentage', 'top_categories']
            missing_fields = [field for field in required_fields if field not in response]
            if missing_fields:
                self.log_test("Dashboard Response Structure", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Dashboard Response Structure", True)

        # Test category report structure
        success, response = self.run_test("Category Report Structure", "GET", "api/reports/category-wise", 200)
        if success and response and isinstance(response, list) and len(response) > 0:
            required_fields = ['category', 'units', 'revenue']
            missing_fields = [field for field in required_fields if field not in response[0]]
            if missing_fields:
                self.log_test("Category Report Structure", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Category Report Structure", True)

    def run_all_tests(self):
        """Run comprehensive API test suite"""
        print("🚀 Starting Store Analytics API Test Suite")
        print(f"📍 Base URL: {self.base_url}")
        print("=" * 60)

        # Test basic connectivity
        self.test_root_endpoint()

        # Test CRUD operations
        sale_id = self.test_create_sale()
        self.test_get_sales()
        self.test_get_sales_with_pagination()

        # Test dashboard endpoints
        self.test_dashboard_stats_today()
        self.test_dashboard_stats_week()
        self.test_dashboard_stats_month()

        # Test report endpoints
        self.test_category_report()
        self.test_price_range_report()
        self.test_customers_list()

        # Test deletion (if we created a sale)
        if sale_id:
            self.test_delete_sale(sale_id)

        # Test error cases
        self.test_invalid_endpoints()

        # Validate response structures
        self.validate_response_structure()

        # Print summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")

        # Print failed tests
        failed_tests = [result for result in self.test_results if not result['success']]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"   • {test['test']}: {test['details']}")

        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = StoreAnalyticsAPITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except KeyboardInterrupt:
        print("\n⚠️  Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n💥 Test suite failed with error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())