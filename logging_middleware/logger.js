const axios = require('axios');

async function Log(stack, level, packageName, message, token) {

    try {

        const response = await axios.post(
            'http://20.207.122.201/evaluation-service/logs',
            {
                stack: stack,
                level: level,
                package: packageName,
                message: message
            },
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        console.log(response.data);

    } catch (error) {

    if (error.response) {

        console.log(error.response.data);

    } else {

        console.log(error.message);

    }

}

}

module.exports = Log;