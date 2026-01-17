// server.js

// 1. IMPORTS AND SETUP
const express = require('express');
const http = require('http');
const { Server } = require("socket.io");

// Create the web server
const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Tell the server to serve files from the "public" folder
// (This is where we will put our HTML file later)
app.use(express.static('public'));

// 2. THE WORLD STATE
let worldState = {
    timeOfDay: 800,
    villagers: {
        "blacksmith_01": { 
            id: "blacksmith_01", 
            name: "Garrick", 
            role: "Blacksmith", // <--- THIS WAS MISSING
            currentAction: "IDLE", 
            position: { x: 0, y: 0, z: 0 } 
        },
        "baker_01": { 
            id: "baker_01", 
            name: "Elara", 
            role: "Baker",      // <--- THIS WAS MISSING
            currentAction: "WALKING", 
            position: { x: 10, y: 0, z: 5 } 
        }
    }
};

// 3. THE SIMULATION LOOP
const TICK_RATE = 1000; // 1 second

function simulationLoop() {
    // 1. ADVANCE TIME
    worldState.timeOfDay += 1;
    if (worldState.timeOfDay >= 2400) worldState.timeOfDay = 0;

    // 2. MOVE THE VILLAGERS (New AI Logic)
    // We loop through every villager in our list
    Object.values(worldState.villagers).forEach(villager => {
        
        // --- SIMPLE MOVEMENT LOGIC ---
        
        if (villager.role === "Blacksmith") {
            // The Blacksmith paces back and forth on the X axis
            // We use Math.sin with time to create a smooth wave motion
            villager.position.x = Math.sin(worldState.timeOfDay * 0.1) * 5;
            villager.currentAction = "PACING";
        } 
        
        else if (villager.role === "Baker") {
            // The Baker walks in a circle
            villager.position.x = Math.cos(worldState.timeOfDay * 0.05) * 8 + 10; // Center at x=10
            villager.position.z = Math.sin(worldState.timeOfDay * 0.05) * 8 + 5;  // Center at z=5
            villager.currentAction = "PATROLLING";
        }
    });

    // 3. LOG & BROADCAST
    // Only log every 10 ticks to keep terminal clean
    if (worldState.timeOfDay % 10 === 0) {
        console.log(`Tick: ${worldState.timeOfDay} | Sent updates for ${Object.keys(worldState.villagers).length} villagers.`);
    }
    
    io.emit('worldUpdate', worldState);
}

// Start the simulation immediately
setInterval(simulationLoop, TICK_RATE);

// 4. CONNECTION EVENTS
// This triggers whenever a new browser connects to the server
io.on('connection', (socket) => {
    console.log('>>> A new viewer connected! ID:', socket.id);

    // OPTIONAL: Send them the state immediately so they don't wait 1 second for the next tick
    socket.emit('worldUpdate', worldState);

    // Handle disconnects
    socket.on('disconnect', () => {
        console.log('<<< A viewer disconnected.');
    });
});

// 5. START THE SERVER
// We listen on port dynamiacally assigned by the cloud provider or 3000 for local testing
const PORT = process.env.PORT || 3000; // Use Cloud Port OR 3000 if local
server.listen(PORT, () => {
    console.log(`Medieval World Server running on port ${PORT}`);
});