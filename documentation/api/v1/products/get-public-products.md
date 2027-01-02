# Get Public Listings by Category and District

## 1. API Name
Public product listings
## 2. Endpoint URL and HTTP Method
`GET /api/v1/products/public`
## 3. Purpose
Returns active listings in a category and district, plus category suggestions for other active listings in that district.
## 4. Authentication
Public. Only active listings are included.
## 5. Request
Required query parameters: `district` and one category value in `categorySlug` or `slug`. Optional `page` and `limit` use product pagination defaults and cap. Category value max 150 characters; district max 100.
## 6. Request Example
```http
GET /api/v1/products/public?categorySlug=food-services&district=Cuttack&page=1&limit=10
```
## 7. Response Type
JSON. `mainListings` are populated with category; `related` contains distinct category IDs matching extracted title/description keywords; `otherListings` contains category names/slugs and counts for other active listings in the district.
## 8. Success Response
`200 OK`
```json
{"success":true,"mainListings":[{"_id":"65f000000000000000000020","title":"Example Catering","category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services"},"address":{"district":"Cuttack","state":"Odisha","pincode":"753001"},"status":"active"}],"related":["65f000000000000000000011"],"otherListings":[{"category":"Home Services","categorySlug":"home-services","count":4}],"total":1,"currentPage":1,"totalPages":1}
```
## 9. Error Responses
- `400` — invalid pagination, missing category/district, or too-long filter.
- `500` — public listings could not be fetched.
## 10. Working Process
The route validates pagination and filters, resolves an active category, fetches active listings for the category and district ordered by Google rating/reviews then creation date, extracts longer words from their title/description to find related categories, and aggregates counts for other active categories in the district. An unknown/inactive category returns empty arrays and zero totals.

