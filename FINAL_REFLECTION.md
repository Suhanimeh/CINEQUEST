# CineQuest – Final Project Reflection

## Introduction

Developing CineQuest was a valuable learning experience that allowed me to apply the concepts covered in Web Programming and Framework 1. The project involved building a movie research and management application using Node.js, Express, MongoDB, and JavaScript. Throughout the development process, I worked on backend API development, database integration, authentication, frontend functionality, deployment, and documentation.

My main goal was to create an application that was not only functional but also organized, secure, and useful for exploring movie information and filming locations.

## Skills and Knowledge Gained

One of the most important things I learned was how to structure a backend application using Express.js. I gained practical experience creating routes, connecting models, handling HTTP requests, validating input, and managing API responses.

Working with MongoDB and Mongoose improved my understanding of database schemas, CRUD operations, data relationships, and persistent storage. I also learned how to use JWT authentication to protect API routes and how to implement ownership checks so users could access their own research dossiers.

On the frontend, I improved my ability to connect JavaScript interfaces to backend APIs, organize CSS, and troubleshoot issues affecting page layouts and functionality.

## Challenges and Problem-Solving

One challenge involved two pages whose user interfaces were not displaying correctly. I investigated the associated stylesheets, identified malformed CSS comment syntax, corrected it, and verified that the page layouts displayed properly.

Another significant challenge occurred while integrating the Global Cinema Explorer. The map background did not initially display correctly because of external tile-provider restrictions and Content Security Policy configuration. I changed the tile provider to Esri World Street Map and updated the required security policy settings in Express using Helmet. This resolved the map display issue.

I also worked through geospatial integration challenges, including storing filming locations as GeoJSON points and configuring the application to display them through Leaflet.

These experiences taught me that successful web development involves more than writing code. It also requires testing, reading errors, understanding how different technologies interact, and applying solutions systematically.

## Advanced Features Implemented

I extended CineQuest with two additional MongoDB features:

1. **Geospatial functionality:** I implemented GeoJSON-based filming location storage and geospatial querying, including a 2dsphere index. The Cinema Explorer uses Leaflet to display filming locations on an interactive map.

2. **MongoDB aggregation:** I implemented aggregation-based analytics to summarize movie data, including genre distribution, release-year trends, and movie ratings. These results are presented through the Film Intelligence dashboard.

These features helped me understand how MongoDB can support more advanced data operations beyond basic CRUD functionality.

## Deployment and Testing

Deploying CineQuest gave me experience configuring a production environment and connecting an Express application to MongoDB Atlas. I learned the importance of environment variables, keeping credentials out of source code, and verifying API functionality after deployment.

I also used Postman to test API endpoints, authentication, CRUD operations, error handling, and other application behaviours. Preparing API documentation and test evidence helped me understand the importance of making an application easier for other developers to use and evaluate.

## What I Would Improve

If I continued developing CineQuest, I would improve its search and filtering experience, add more comprehensive automated tests, and expand the analytics dashboard with additional visualizations.

I would also improve error reporting and monitoring, optimize performance for larger datasets, and further refine the user interface to provide a more consistent experience across devices.

## Conclusion

Overall, CineQuest helped me strengthen my understanding of full-stack web development and gave me practical experience integrating multiple technologies into one application.

The most valuable part of this project was learning how to identify and solve real development problems independently. From database operations and authentication to geospatial functionality and deployment, each stage helped me become more confident in building and maintaining web applications.

I am proud of the final result because it demonstrates my ability to develop, test, document, and deploy a complete web application while continuing to learn from technical challenges.
