// Server setup using ES module syntax
import express from 'express';
import cors from 'cors';
import fileUpload from 'express-fileupload';

// Remove body-parser, use built-in Express middleware instead
// import bodyParser from 'body-parser'; 

// Load routers
import ngoRouter from './router/ngorouter.js';
import rescueRouter from './router/resqrequestrouter.js';

const app = express();

// --- CRITICAL MIDDLEWARE ---
app.use(cors());

// Enable express to handle JSON and URL-encoded data from the frontend
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Enable file uploading
app.use(fileUpload());
// --- END CRITICAL MIDDLEWARE ---


// --- 1. Fixes "Cannot GET /" error (Test Route) ---
app.get('/', (req, res) => {
    res.send('Backend Server is running and ready for API requests.');
});
// ----------------------------------------------------


// --- 2. Main Application Routes ---
// If your registration is for NGOs, the path is /ngo/register
app.use("/ngo", ngoRouter);

// If your rescue requests are here, the path is /rescue/save
app.use("/rescue", rescueRouter); 
// ------------------------------------


const PORT = 3001;
app.listen(PORT, () => {
    console.log(`server invoked at link http://localhost:${PORT}`);
});
