const admin = require('firebase-admin');

// Initialize Firebase Admin using Environment Variables
if (!admin.apps.length) {
    try {
        // Vercel Environment Variables store JSON as a string
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } catch (error) {
        console.error('Firebase initialization error', error);
    }
}

export default async function handler(req, res) {
    // Only allow POST requests
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const { playerName, score, secretKey } = req.body;

    // VERY IMPORTANT: Check the secret key to prevent forged requests!
    // Must match the key set in Unity's FirebaseInitKnife.cs
    if (secretKey !== "KNIFE_ON_SUPER_SECRET_123") {
        return res.status(401).json({ error: 'Unauthorized: Invalid Secret Key' });
    }

    if (!playerName || score === undefined) {
        return res.status(400).json({ error: 'Missing playerName or score' });
    }

    // Construct the notification message
    const message = {
        notification: {
            title: "New High Score!",
            body: `${playerName} took the lead with ${score}! Think you can beat him?`
        },
        topic: "leaderboard_updates"
    };

    try {
        // Send a message to devices subscribed to the given topic
        const response = await admin.messaging().send(message);
        console.log('Successfully sent message:', response);
        return res.status(200).json({ success: true, messageId: response });
    } catch (error) {
        console.error('Error sending message:', error);
        return res.status(500).json({ error: 'Failed to send notification' });
    }
}
