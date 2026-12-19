# Requirements Document

## Introduction

This document specifies the requirements for a proof-of-concept web application that integrates with the Google Route Optimization API. The application enables users to plan delivery routes by configuring multiple vehicles with capacity constraints, defining a common starting point, and specifying multiple delivery stops with associated weights and durations. The system generates optimized routes and displays them on an interactive map with shareable Google Maps links.

## Glossary

- **Route Optimization Application**: The web-based system that interfaces with Google Route Optimization API
- **Vehicle**: A delivery vehicle with a specified capacity constraint measured in weight units
- **Delivery Stop**: A destination address requiring a delivery with specified weight and time duration
- **Start Point**: The common origin address from which all vehicles begin their routes
- **Route**: An ordered sequence of delivery stops assigned to a specific vehicle
- **Google Maps Link**: A shareable URL that displays a route in Google Maps
- **API Key**: A Google Cloud API key with Route Optimization API access

## Requirements

### Requirement 1

**User Story:** As a logistics planner, I want to configure multiple vehicles with their capacities, so that I can model my available fleet for route optimization.

#### Acceptance Criteria

1. WHEN a user adds a vehicle THEN the Route Optimization Application SHALL create a new vehicle entry with a capacity field
2. WHEN a user specifies vehicle capacity THEN the Route Optimization Application SHALL accept positive numeric values representing weight units
3. WHEN a user removes a vehicle THEN the Route Optimization Application SHALL delete that vehicle from the configuration
4. WHEN a user views the vehicle list THEN the Route Optimization Application SHALL display all configured vehicles with their capacities
5. WHEN a user attempts to add a vehicle with invalid capacity THEN the Route Optimization Application SHALL prevent the addition and display a validation error

### Requirement 2

**User Story:** As a logistics planner, I want to define a single start point for all vehicles, so that routes begin from my warehouse or depot location.

#### Acceptance Criteria

1. WHEN a user enters a start point address THEN the Route Optimization Application SHALL accept and store the address as text
2. WHEN a user submits the start point THEN the Route Optimization Application SHALL validate that the address is not empty
3. WHEN the start point is configured THEN the Route Optimization Application SHALL use this location as the origin for all vehicle routes

### Requirement 3

**User Story:** As a logistics planner, I want to add multiple delivery stops with addresses, weights, and durations, so that I can specify all delivery requirements for optimization.

#### Acceptance Criteria

1. WHEN a user adds a delivery stop THEN the Route Optimization Application SHALL create an entry with address, weight, and duration fields
2. WHEN a user specifies delivery weight THEN the Route Optimization Application SHALL accept positive numeric values
3. WHEN a user specifies stop duration THEN the Route Optimization Application SHALL accept positive numeric values representing time in minutes
4. WHEN a user removes a delivery stop THEN the Route Optimization Application SHALL delete that stop from the configuration
5. WHEN a user attempts to add a stop with missing required fields THEN the Route Optimization Application SHALL prevent the addition and display validation errors
6. WHEN a user views the delivery stops list THEN the Route Optimization Application SHALL display all stops with their addresses, weights, and durations
7. WHEN a user chooses remove all stops THEN the Route Optimization Application SHALL delete every delivery stop from the configuration

### Requirement 4

**User Story:** As a logistics planner, I want to provide my Google API key through the interface, so that I can use the Route Optimization API without requiring a backend server.

#### Acceptance Criteria

1. WHEN a user enters an API key THEN the Route Optimization Application SHALL store the key for API requests
2. WHEN a user submits optimization without an API key THEN the Route Optimization Application SHALL prevent the request and display an error message
3. WHEN the API key field is displayed THEN the Route Optimization Application SHALL mask the key characters for security
4. WHEN API requests are made THEN the Route Optimization Application SHALL include the user-provided API key in the request headers

### Requirement 5

**User Story:** As a logistics planner, I want to request route optimization based on my configured vehicles and stops, so that I can generate efficient delivery routes.

#### Acceptance Criteria

1. WHEN a user submits an optimization request THEN the Route Optimization Application SHALL send vehicle configurations, start point, and delivery stops to the Google Route Optimization API
2. WHEN the API returns optimized routes THEN the Route Optimization Application SHALL parse and store the route assignments
3. WHEN the API request fails THEN the Route Optimization Application SHALL display an error message with failure details
4. WHEN optimization is in progress THEN the Route Optimization Application SHALL display a loading indicator
5. WHEN optimization completes successfully THEN the Route Optimization Application SHALL display the generated routes

### Requirement 6

**User Story:** As a logistics planner, I want to view optimized routes on an interactive map, so that I can visualize the delivery paths for each vehicle.

#### Acceptance Criteria

1. WHEN routes are generated THEN the Route Optimization Application SHALL display a map showing all routes
2. WHEN displaying routes THEN the Route Optimization Application SHALL use distinct visual markers or colors for each vehicle's route
3. WHEN a route is displayed THEN the Route Optimization Application SHALL show the start point and all delivery stops for that vehicle
4. WHEN multiple routes exist THEN the Route Optimization Application SHALL render all routes simultaneously on the map

### Requirement 7

**User Story:** As a logistics planner, I want to copy Google Maps links for each route, so that I can share navigation instructions with drivers.

#### Acceptance Criteria

1. WHEN a route is generated THEN the Route Optimization Application SHALL create a Google Maps URL containing the route waypoints
2. WHEN a user clicks a copy button for a route THEN the Route Optimization Application SHALL copy the Google Maps link to the clipboard
3. WHEN a link is copied THEN the Route Optimization Application SHALL display a confirmation message
4. WHEN a Google Maps link is opened THEN the Route Optimization Application SHALL ensure the link contains the start point and all stops in the correct sequence

### Requirement 8

**User Story:** As a developer, I want the application built with modern web technologies and deployable to Cloudflare Pages, so that it can be hosted as a static site without server infrastructure.

#### Acceptance Criteria

1. WHEN the application is built THEN the Route Optimization Application SHALL use Vite as the build tool
2. WHEN the application renders UI THEN the Route Optimization Application SHALL use React components
3. WHEN forms are implemented THEN the Route Optimization Application SHALL use TanStack Form for form management
4. WHEN styles are applied THEN the Route Optimization Application SHALL use Tailwind CSS for styling
5. WHEN the application is deployed THEN the Route Optimization Application SHALL be compatible with Cloudflare Pages static hosting
6. WHEN API requests are made THEN the Route Optimization Application SHALL execute them client-side without requiring a backend server

### Requirement 9

**User Story:** As a logistics planner, I want my form data persisted across page refreshes, so that I don't lose my configuration when the browser reloads.

#### Acceptance Criteria

1. WHEN a user enters form data THEN the Route Optimization Application SHALL store the data in browser local storage
2. WHEN the page is refreshed THEN the Route Optimization Application SHALL restore all form data from local storage
3. WHEN form data is updated THEN the Route Optimization Application SHALL update the local storage immediately
4. WHEN a user clears their browser data THEN the Route Optimization Application SHALL handle missing local storage gracefully

### Requirement 10

**User Story:** As a logistics planner, I want geocoding results cached, so that I don't waste API quota re-geocoding the same addresses.

#### Acceptance Criteria

1. WHEN an address is geocoded THEN the Route Optimization Application SHALL store the result in local storage with the address as key
2. WHEN the same address is geocoded again THEN the Route Optimization Application SHALL retrieve the cached coordinates without making an API call
3. WHEN cached geocoding data exists THEN the Route Optimization Application SHALL use it for optimization requests
4. WHEN geocoding fails THEN the Route Optimization Application SHALL not cache the failed result

### Requirement 11

**User Story:** As a logistics planner, I want to edit existing delivery stops, so that I can correct mistakes without deleting and re-adding stops.

#### Acceptance Criteria

1. WHEN a user clicks edit on a delivery stop THEN the Route Optimization Application SHALL display the stop's data in editable form fields
2. WHEN a user modifies stop data THEN the Route Optimization Application SHALL validate the changes using the same rules as adding stops
3. WHEN a user saves edited stop data THEN the Route Optimization Application SHALL update the stop in the list with the new values
4. WHEN a user cancels editing THEN the Route Optimization Application SHALL restore the original stop data without changes

### Requirement 12

**User Story:** As a logistics planner, I want to edit existing vehicles, so that I can adjust capacity without deleting and re-adding vehicles.

#### Acceptance Criteria

1. WHEN a user clicks edit on a vehicle THEN the Route Optimization Application SHALL display the vehicle's capacity in an editable form field
2. WHEN a user modifies vehicle capacity THEN the Route Optimization Application SHALL validate the change using the same rules as adding vehicles
3. WHEN a user saves edited vehicle data THEN the Route Optimization Application SHALL update the vehicle in the list with the new capacity
4. WHEN a user cancels editing THEN the Route Optimization Application SHALL restore the original vehicle capacity without changes

### Requirement 13

**User Story:** As a logistics planner, I want to assign names to vehicles, so that I can identify them more easily than by capacity alone.

#### Acceptance Criteria

1. WHEN a user adds a vehicle THEN the Route Optimization Application SHALL accept an optional name field
2. WHEN a vehicle has a name THEN the Route Optimization Application SHALL display the name alongside the capacity
3. WHEN a vehicle has no name THEN the Route Optimization Application SHALL display a default identifier
4. WHEN displaying routes THEN the Route Optimization Application SHALL use vehicle names in route labels and map markers

### Requirement 14

**User Story:** As a developer, I want the Google Cloud Project ID stored in environment variables, so that it is not hardcoded in the source code.

#### Acceptance Criteria

1. WHEN the application initializes THEN the Route Optimization Application SHALL read the Google Cloud Project ID from environment variables
2. WHEN the Project ID is missing THEN the Route Optimization Application SHALL display an error message indicating the missing configuration
3. WHEN API requests require the Project ID THEN the Route Optimization Application SHALL use the value from environment variables

### Requirement 15

**User Story:** As a logistics planner, I want to import delivery stops from a CSV file, so that I can add many stops without entering each one by hand.

#### Acceptance Criteria

1. WHEN a user imports a CSV file THEN the Route Optimization Application SHALL accept a header row with the columns `address`, `weight`, and `duration`
2. WHEN a CSV file is imported successfully THEN the Route Optimization Application SHALL append the imported stops to the existing delivery stops list
3. WHEN a CSV row has a missing address, a non-positive weight, or a non-positive duration THEN the Route Optimization Application SHALL reject the whole file and leave the existing stops unchanged
4. WHEN a CSV file is missing a required header, is empty, or cannot be parsed THEN the Route Optimization Application SHALL reject the file and display an error
5. WHEN imported stops are added THEN the Route Optimization Application SHALL apply the same validation rules used when adding a stop manually
6. WHEN the delivery stops section is displayed THEN the Route Optimization Application SHALL show an example of the expected CSV import format
7. WHEN the delivery stops section is displayed THEN the Route Optimization Application SHALL provide a downloadable example CSV file

### Requirement 16

**User Story:** As a logistics planner, I want to export calculated route details to CSV, so that I can share stop order, route totals, and navigation links outside the application.

#### Acceptance Criteria

1. WHEN optimized routes are displayed THEN the Route Optimization Application SHALL provide a control to export the route details as a CSV file
2. WHEN routes are exported THEN the Route Optimization Application SHALL write one row per assigned delivery stop
3. WHEN routes are exported THEN the Route Optimization Application SHALL include start point, vehicle name, stop sequence, stop address, stop weight, stop duration, arrival time, route distance, route duration, and the Google Maps navigation link for that vehicle
4. WHEN a route has a Google Maps navigation link THEN the Route Optimization Application SHALL include that same link on every exported row for the vehicle

### Requirement 17

**User Story:** As a logistics planner, I want each vehicle's Google Maps link shown with its route details, so that I can copy navigation instructions without a separate links section.

#### Acceptance Criteria

1. WHEN optimized routes are displayed THEN the Route Optimization Application SHALL show each vehicle's Google Maps link inside that vehicle's Route Details card
2. WHEN a user clicks copy for a route link THEN the Route Optimization Application SHALL copy the Google Maps link to the clipboard and display a confirmation
3. WHEN Route Details are displayed THEN the Route Optimization Application SHALL present the Google Maps link as a clickable URL
4. WHEN optimized routes are displayed THEN the Route Optimization Application SHALL omit the separate Google Maps Navigation Links section
