# Stage 1

## Notification System REST API Design

The notification platform supports real-time notifications for students regarding placements, events, and results.

### Core Features
- Send notifications
- Retrieve notifications


---

## 1. Get Notifications

### Endpoint
GET /notifications

### Response

```json
{
  "notifications": [
    {
      "ID": "cda032d8-5d48-43fd-9b89-33c28bbe3bdf",
      "Type": "Placement",
      "Message": "Amgen Inc. hiring",
      "Timestamp": "2026-05-06 08:54:57",
      "priorityScore": 47.99415777777778
    },
    {
      "ID": "b1841ad6-907a-4b72-ae4f-3bd80d032024",
      "Type": "Placement",
      "Message": "Booking Holdings Inc. hiring",
      "Timestamp": "2026-05-06 04:24:17",
      "priorityScore": 43.48304666666667
    },
    {
      "ID": "4bb112cd-a75a-433e-8ca7-9411663c8862",
      "Type": "Placement",
      "Message": "Berkshire Hathaway Inc. hiring",
      "Timestamp": "2026-05-05 21:24:29",
      "priorityScore": 36.48638
    },
    {
      "ID": "5632b08c-0af8-46dc-a378-116f7d30efcd",
      "Type": "Placement",
      "Message": "Apple Inc. hiring",
      "Timestamp": "2026-05-05 16:54:25",
      "priorityScore": 31.98526888888889
    },
    {
      "ID": "8d45c38d-f28b-4e2f-8d77-91d5caf8ffd0",
      "Type": "Event",
      "Message": "traditional-day",
      "Timestamp": "2026-05-06 02:24:37",
      "priorityScore": 31.488602222222223
    }
  ]
}
```

---

## 2. Create Notification

### Endpoint
POST /notifications

### Request

```json
{
  "studentId": 1042,
  "type": "Placement",
  "message": "Amazon hiring drive announced"
}
```

### Response

```json
{
  "message": "Notification created successfully"
}
```

---

## 3. Mark Notification as Read

### Endpoint
PUT /notifications/:id/read

### Response

```json
{
  "message": "Notification marked as read"
}
```

---

## 4. Delete Notification

### Endpoint
DELETE /notifications/:id

### Response

```json
{
  "message": "Notification deleted successfully"
}
```

---

## Real-Time Notification Mechanism

WebSockets can be used for real-time notifications.

### Flow
1. User logs into application
2. Client establishes WebSocket connection
3. Server pushes notifications instantly
4. Notifications appear without refreshing the page

### Benefits
- Real-time updates
- Better user experience
- Reduced repeated API polling

---

# Stage 2

## Database Selection

A relational database such as PostgreSQL can be used for storing notifications because:
- structured data handling is required
- querying unread notifications is frequent
- indexing support is strong
- transactions are reliable

---

## Notifications Table Schema

| Column Name | Data Type | Description |
|---|---|---|
| id | UUID | Unique notification ID |
| studentId | INT | Student identifier |
| type | VARCHAR | Notification type |
| message | TEXT | Notification content |
| isRead | BOOLEAN | Read status |
| createdAt | TIMESTAMP | Notification creation time |

---


## Problems as Data Volume Increases

As notification count increases:
- query execution becomes slower
- sorting large datasets becomes expensive
- database load increases
- response latency increases

---

## Solutions

### 1. Indexing

```sql
CREATE INDEX idx_student_read
ON notifications(studentId, isRead);
```

Benefits:
- faster filtering and reduced query time

---


### 2. Archiving Old Notifications

Older notifications can be moved to archive tables to reduce active dataset size.

---

### 3. Caching

Frequently accessed notifications can be stored in Redis cache.


---

## REST API Related Queries

### Get Unread Notifications

```sql
SELECT *
FROM notifications
WHERE studentId = 1042
AND isRead = false
ORDER BY createdAt DESC;
```

---

### Mark Notification as Read

```sql
UPDATE notifications
SET isRead = true
WHERE id = 'n101';
```

---

### Delete Notification

```sql
DELETE FROM notifications
WHERE id = 'n101';
```

---

## NoSQL Alternative

MongoDB can also be used because:
- schema flexibility
- easy horizontal scaling
- high write throughput

However, PostgreSQL is preferred because:
- notification schema is structured
- filtering and indexing are important
- SQL querying is more suitable

---

# Stage 3

## Query Analysis

### Existing Query

```sql
SELECT * FROM notifications
WHERE studentId = 1042
AND isRead = false
ORDER BY createdAt DESC;
```

---

## Problems

- Full table scan may occur
- Sorting millions of rows is expensive
- Query performance decreases as data grows

---

## Better Solution

Use a composite index.

```sql
CREATE INDEX idx_notifications
ON notifications(studentId, isRead, createdAt DESC);
```

Benefits:
- faster filtering
- faster sorting
- improved query performance

---

## Why Adding Indexes on Every Column is Bad

Problems:
- increased storage usage
- slower insert operations
- slower update operations
- unnecessary overhead

Indexes should only be added on frequently queried columns.

---

## Query for Placement Notifications in Last 7 Days

```sql
SELECT *
FROM notifications
WHERE type = 'Placement'
AND createdAt >= NOW() - INTERVAL '7 days';
```

---

# Stage 4

## Performance Improvements

Fetching notifications on every page load increases DB traffic and server load.

---

## Solutions

### 1. Caching

Store recent notifications in Redis.

Benefits:
- faster response
- reduced DB load

Tradeoff:
- cache invalidation complexity

---


### 2. WebSockets

Push only new notifications instead of repeatedly fetching all notifications.

Benefits:
- real-time updates
- reduced polling

Tradeoff:
- persistent connection management required

---

# Stage 5

## Problems in Existing Implementation

### Existing Issues
- email failures stop execution
- synchronous execution is slow
- no retry mechanism
- poor scalability
- tightly coupled operations

---

## Better Architecture

Use asynchronous processing with queues.

### Improved Flow
1. Save notification in database
2. Push task into message queue
3. Worker service sends emails
4. Retry failed operations

---

## Technologies
- RabbitMQ
- Kafka
- Worker services

---

## Revised Pseudocode

```python
function notify_all(student_ids, message):

    for student_id in student_ids:

        save_to_db(student_id, message)

        queue.publish({
            studentId: student_id,
            message: message
        })


worker():

    while true:

        task = queue.consume()

        try:

            send_email(task.studentId, task.message)

            push_to_app(task.studentId, task.message)

        except:

            retry(task)
```

---

## Benefits
- scalable
- fault tolerant
- retry support
- faster execution
- non-blocking processing

---

# Stage 6

## Priority Notification System

Priority is determined using:
- notification type
- recency

### Priority Order
1. Placement
2. Event
3. Result

---

## Approach Used

Each notification receives a score.

### Type Scores

| Type | Score |
|---|---|
| Placement | 30 |
| Event | 20 |
| Result | 10 |

Additional recency bonus is added using timestamps.

Notifications are sorted by priority score and top 10 notifications are returned.

---

## Optimization

Instead of storing all notifications repeatedly:
- only top 10 notifications are maintained
- sorting is applied efficiently
- middleware logging is integrated

---

## Implementation

The backend service:
- fetches notifications from API
- calculates priority score
- sorts notifications
- returns top 10 notifications

Logging middleware is used throughout the implementation.