const express = require('express');

const axios = require('axios');

const Log = require('../logging_middleware/logger');

const app = express();

app.use(express.json());

const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJjaC5zYy51NGFpZTIzMDQxQGNoLnN0dWRlbnRzLmFtcml0YS5lZHUiLCJleHAiOjE3NzgwNjAzNzEsImlhdCI6MTc3ODA1OTQ3MSwiaXNzIjoiQWZmb3JkIE1lZGljYWwgVGVjaG5vbG9naWVzIFByaXZhdGUgTGltaXRlZCIsImp0aSI6IjZmYTM3ZGIyLTQ3MjctNDI4Zi05ODg2LTI4ZTI5YjhiMDFkNyIsImxvY2FsZSI6ImVuLUlOIiwibmFtZSI6InBhcnZhdGh5IHZpbm9kIiwic3ViIjoiYTNjMzQwNDItOGQ1Yi00NjM1LTllM2QtYzU1ZWFmOTA3MTFkIn0sImVtYWlsIjoiY2guc2MudTRhaWUyMzA0MUBjaC5zdHVkZW50cy5hbXJpdGEuZWR1IiwibmFtZSI6InBhcnZhdGh5IHZpbm9kIiwicm9sbE5vIjoiY2guc2MudTRhaWUyMzA0MSIsImFjY2Vzc0NvZGUiOiJQVEJNbVEiLCJjbGllbnRJRCI6ImEzYzM0MDQyLThkNWItNDYzNS05ZTNkLWM1NWVhZjkwNzExZCIsImNsaWVudFNlY3JldCI6ImNDemdzWm56R0pKV21VelcifQ.iwWCEwkueLziGms6J9OauBVhzpK201-YKSFboh0S1Yk";

async function getNotifications() {

    await Log(
        "backend",
        "info",
        "service",
        "Fetching notifications",
        token
    );

    const response = await axios.get(
        'http://20.207.122.201/evaluation-service/notifications',
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    return response.data.notifications;

}

function calculatePriority(notification) {

    let score = 0;


    if (notification.Type === "Placement") {

        score += 30;

    } else if (notification.Type === "Event") {

        score += 20;

    } else {

        score += 10;

    }


    const currentTime = new Date();

    const notificationTime = new Date(notification.Timestamp);

    const diffHours =
        (currentTime - notificationTime) / (1000 * 60 * 60);

    score += Math.max(0, 24 - diffHours);

    return score;

}


function getTopNotifications(notifications) {

    for (let notification of notifications) {

        notification.priorityScore =
            calculatePriority(notification);

    }

    notifications.sort((a, b) => {

        return b.priorityScore - a.priorityScore;

    });

    return notifications.slice(0, 10);

}


app.get('/notifications/top', async (req, res) => {

    try {

        await Log(
            "backend",
            "info",
            "route",
            "Top notifications API called",
            token
        );

        const notifications = await getNotifications();

        const topNotifications =
            getTopNotifications(notifications);


        await Log(
            "backend",
            "info",
            "handler",
            "Top notifications generated",
            token
        );

        res.status(200).json(topNotifications);

    } catch (error) {

        await Log(
            "backend",
            "error",
            "handler",
            "Notification processing failed",
            token
        );

        res.status(500).json({
            message: error.message
        });

    }

});


app.listen(3001, async () => {

    await Log(
        "backend",
        "info",
        "service",
        "Notification server started",
        token
    );

});