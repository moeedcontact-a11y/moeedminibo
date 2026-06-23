const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { startBot } = require('./index.js'); // Assuming your index.js exports the start function

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public')); // Assuming your frontend is in a 'public' folder

app.post('/api/pair', async (req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
        return res.status(400).send({ message: 'Phone number is required' });
    }

    try {
        const pairingCode = await startBot(phoneNumber); // Modify index.js to return the code
        res.send({ success: true, pairingCode });
    } catch (error) {
        res.status(500).send({ success: false, message: 'Failed to generate pairing code' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});