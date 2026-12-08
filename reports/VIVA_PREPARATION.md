# SwiftParcel — Viva Preparation

## Short answers

1. **What is SwiftParcel?** A courier booking and tracking app. A customer books a shipment and follows it with its tracking ID.
2. **Architecture?** React/Vite is the client; Express/Node exposes APIs; MongoDB stores customers, hubs, and parcels through Mongoose.
3. **Why React?** It builds the interface from reusable components; SwiftParcel reuses forms, cards, and layout pieces across pages.
4. **Why Express and Node?** Express routes HTTP requests and Node runs JavaScript on the server; SwiftParcel uses them for auth, parcel, and hub APIs.
5. **Why MongoDB and Mongoose?** MongoDB stores document-shaped data; Mongoose adds schemas, validation, references, and query helpers.
6. **What is JWT?** A signed token a client sends with protected requests. SwiftParcel checks it in `authGuard` and loads the current user.
7. **Why bcrypt?** It hashes passwords before storage and verifies a login without saving plaintext passwords.
8. **What is middleware?** A function in the request pipeline. `authGuard` verifies the token and `authorize` checks the user role.
9. **What are REST APIs?** HTTP endpoints that operate on resources. For example, `POST /api/v1/parcels` creates a booking.
10. **What is lazy loading?** Loading a page's code when needed instead of including every page in the first bundle; SwiftParcel lazy-loads route pages.
11. **What is `React.lazy`?** React's way to import a component on demand; `App.jsx` uses it for pages such as `AgentPanel`.
12. **What is Suspense?** A boundary that shows a fallback while lazy code loads. SwiftParcel displays a loading spinner.
13. **What is caching?** Keeping recent results so a repeated read can avoid another database query; SwiftParcel caches read-heavy API results in memory.
14. **What is node-cache?** The in-process Node package holding those results; it is already a backend dependency.
15. **What is TTL?** Time to live: how long a cached result remains valid. SwiftParcel uses 60 seconds.
16. **HIT and MISS?** HIT means the cache returned the result; MISS means the loader fetched and cached it. API responses include the status and measured `timingMs`.
17. **Why invalidate after writes?** To prevent users seeing old data. Booking, cancellation, status changes, and hub edits clear related entries.
18. **What is EventEmitter?** Node's built-in mechanism for publishing named events and calling registered listeners; SwiftParcel uses it for booking notifications.
19. **Event and listener?** `parcelBooked` is the event name; the registered notification handler is its listener.
20. **What is asynchronous processing?** Work scheduled to finish later without holding up the current response. Notification work runs after booking responds.
21. **Why after HTTP completion?** It keeps notification processing from delaying the booking response; the event is scheduled from the response `finish` callback.
22. **What are the models for?** Customer stores account/role data, Hub stores courier locations, and Parcel stores booking, route, recipient, and status data.
23. **Booking flow?** The customer submits the form; the API validates hubs and input, calculates the charge, saves the parcel, returns its tracking ID, then schedules `parcelBooked`.
24. **Tracking flow?** The client requests `/api/v1/parcels/track/:trackingId`; the API finds the parcel, populates hub details, and returns public tracking fields, with cache metadata.
25. **Customer vs agent?** Customers book, view, and cancel their own booked parcels. Agents view all parcels and advance status one step; protected routes and APIs enforce these roles.

## 3–5 minute practical demo

1. Start MongoDB-accessible backend and Vite frontend using the commands in the final report.
2. Register or log in as a customer; show the dashboard and active hub list.
3. Book a parcel; point out the server-calculated charge and tracking ID.
4. Show the parcel in **My Parcels**, then search the tracking ID on **Track Parcel**.
5. Repeat a read or run `node --test tests/cache-events.test.js` from `backend` to show cache HIT/MISS and TTL behavior.
6. If a pre-provisioned agent account is available, update the parcel in **Agent Panel** and show the new tracking status.

For terminal verification, show backend `npm test`, frontend `npm test`, and frontend `npm run build`. The current Atlas configuration requires the exam computer's IP to be allow-listed before a live database demo.
