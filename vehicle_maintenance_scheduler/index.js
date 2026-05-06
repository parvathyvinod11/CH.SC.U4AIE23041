const express = require('express');

const axios = require('axios');

const Log = require('../logging_middleware/logger');

const app = express();

app.use(express.json());

const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJjaC5zYy51NGFpZTIzMDQxQGNoLnN0dWRlbnRzLmFtcml0YS5lZHUiLCJleHAiOjE3NzgwNjE2MjgsImlhdCI6MTc3ODA2MDcyOCwiaXNzIjoiQWZmb3JkIE1lZGljYWwgVGVjaG5vbG9naWVzIFByaXZhdGUgTGltaXRlZCIsImp0aSI6IjFhODgzMzQyLWUxM2YtNDJkNS05YTM4LTgzZjhmMGU4OWJjMSIsImxvY2FsZSI6ImVuLUlOIiwibmFtZSI6InBhcnZhdGh5IHZpbm9kIiwic3ViIjoiYTNjMzQwNDItOGQ1Yi00NjM1LTllM2QtYzU1ZWFmOTA3MTFkIn0sImVtYWlsIjoiY2guc2MudTRhaWUyMzA0MUBjaC5zdHVkZW50cy5hbXJpdGEuZWR1IiwibmFtZSI6InBhcnZhdGh5IHZpbm9kIiwicm9sbE5vIjoiY2guc2MudTRhaWUyMzA0MSIsImFjY2Vzc0NvZGUiOiJQVEJNbVEiLCJjbGllbnRJRCI6ImEzYzM0MDQyLThkNWItNDYzNS05ZTNkLWM1NWVhZjkwNzExZCIsImNsaWVudFNlY3JldCI6ImNDemdzWm56R0pKV21VelcifQ.drFUA2Qw31i_h5xLwgTYoKXDJGGxqb38KXsrWaJsxAI";


async function getDepartments() {

    await Log(
        "backend",
        "info",
        "service",
        "Fetching departments",
        token
    );

    const response = await axios.get(
        'http://20.207.122.201/evaluation-service/depots',
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );
    
    return response.data.depots;

}

async function getVehicles() {

    await Log(
        "backend",
        "info",
        "service",
        "Fetching vehicles",
        token
    );

    const response = await axios.get(
        'http://20.207.122.201/evaluation-service/vehicles',
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    return response.data.vehicles;

}



function optimizeTasks(tasks, maxHours) {

    tasks.sort((a, b) => {

        return (b.Impact / b.Duration) -
               (a.Impact / a.Duration);

    });

    let selectedTasks = [];

    let totalHours = 0;

    let totalImpact = 0;


    for (let task of tasks) {

        if (totalHours + task.Duration <= maxHours) {

            selectedTasks.push(task);

            totalHours += task.Duration;

            totalImpact += task.Impact;

        }

    }

    return {

        selectedTasks,
        totalHours,
        totalImpact

    };

}


app.get('/schedule', async (req, res) => {

    try {

        await Log(
            "backend",
            "info",
            "route",
            "Schedule API called",
            token
        );

        const departments = await getDepartments();

        const vehicles = await getVehicles();

        let finalResult = [];


        for (let dept of departments) {

            const optimizedResult = optimizeTasks(
                vehicles,
                dept.MechanicHours
            );

            finalResult.push({

                departmentID: dept.ID,

                totalHoursUsed: optimizedResult.totalHours,

                totalImpactScore: optimizedResult.totalImpact,

                selectedTasks: optimizedResult.selectedTasks

            });

        }
        await Log(
            "backend",
            "info",
            "handler",
            "Schedule generated successfully",
            token
        );
        res.status(200).json(finalResult);

    } catch (error) {

        await Log(
            "backend",
            "error",
            "handler",
            "Schedule generation failed",
            token
        );

    res.status(500).json({
    message: error.message
});

    }

});

app.listen(3000, async () => {

    await Log(
        "backend",
        "info",
        "service",
        "Server started",
        token
    );

    console.log("Server running on port 3000");

});