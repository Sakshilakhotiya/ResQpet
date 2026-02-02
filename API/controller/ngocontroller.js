// Don't forget to import bcrypt at the top of your controller file:
import bcrypt from 'bcrypt'; 
import '../model/connection.js'
import ngoSchemaModel from '../model/ngomodel.js';
import url from 'url';
import jwt from 'jsonwebtoken';
import rs from 'randomstring';
import { sendStatusEmail } from './emailcontroller.js';

export const save = async (req, res) => {
  console.log("--- START NGO REGISTRATION PROCESS ---");

  var ngoList = await ngoSchemaModel.find();
  var len = ngoList.length;
  // Note: This sequential ID assignment should ideally be done by MongoDB/Mongoose
  var _id = (len == 0) ? 1 : ngoList[len - 1]._id + 1;
  var ngoDetail = req.body;
  
  try {
    // 1. Hash the password before creating the document
    const hashedPassword = await bcrypt.hash(ngoDetail.password, 10);
    
    // 2. Prepare the final document with the hashed password
    ngoDetail = { 
        ...ngoDetail, 
        "_id": _id, 
        "password": hashedPassword, // Use the hashed password
        "role": "ngo", 
        "status": 0, // Default to pending
        "info": Date() 
    }

    const ngos = await ngoSchemaModel.create(ngoDetail);
    res.status(201).json({ "status": true });
  }
  catch (err) {
    console.log("NGO REGISTRATION FAILED:");
    // Log the specific validation error details
    if (err.errors) {
        console.log("Validation Error Details:", err.errors);
        res.status(400).json({ "status": false, "result": "Registration failed due to invalid data." });
    } else {
        console.log(err);
        res.status(500).json({ "status": false, "result": "An unexpected server error occurred." });
    }
  }
}

// FETCH function with LIMIT, SKIP, and SORT applied
export const fetch = async (req, res) => {
    // Extract query parameters from the URL (e.g., ?status=0&limit=10&skip=20&sort_by=name)
    const queryParams = url.parse(req.url, true).query;
    
    // Default values for pagination and sorting
    const limit = parseInt(queryParams.limit) || 10; // Default limit 10
    const skip = parseInt(queryParams.skip) || 0;    // Default skip 0
    // Use an object to specify the field and direction for sorting (1=asc, -1=desc)
    // Default sorting by _id ascending
    const sortField = queryParams.sort_by || '_id'; 
    const sortDirection = parseInt(queryParams.sort_dir) || 1; // 1 for ascending, -1 for descending

    // Separate Mongoose query conditions (like status=0) from pagination/sort parameters
    const condition_obj = { ...queryParams };
    delete condition_obj.limit;
    delete condition_obj.skip;
    delete condition_obj.sort_by;
    delete condition_obj.sort_dir;


    console.log("Fetch Request Conditions:", condition_obj);
    console.log(`Pagination: Limit=${limit}, Skip=${skip}, Sort: ${sortField} (${sortDirection})`);

    try {
        // Build the MongoDB query chain
        const ngoQuery = ngoSchemaModel.find(condition_obj)
            .sort({ [sortField]: sortDirection }) // Apply sort()
            .skip(skip)                          // Apply skip()
            .limit(limit);                       // Apply limit()

        const ngo = await ngoQuery.exec(); // Execute the query

        if (ngo.length !== 0) {
            res.status(200).json({ "ngo": ngo });
        } else {
            res.status(404).json({ "result": "not found" });
        }
    } catch (error) {
        console.error("Fetch operation failed:", error);
        res.status(500).json({ "result": "Error during fetch operation." });
    }
};


export const update = async (req, res) => {
  console.log("hi");
  var condition_obj = (req.body.condition_obj);
  var content_obj = req.body.content_obj;
  console.log(condition_obj);
  var ngo = await ngoSchemaModel.findOne(condition_obj);
  //console.log(ngo);
  if (ngo) {
    var update_ngo = await ngoSchemaModel.updateOne(req.body.condition_obj, { $set: req.body.content_obj });
    if (update_ngo) {
      if (content_obj.status === 1) {
        await sendStatusEmail(ngo.email, ngo.name, "approved");
      } else if (content_obj.status === 0) {
        await sendStatusEmail(ngo.email, ngo.name, "blocked");
      }

      res.status(200).json({ "result": "ngo-updated successfully" });

    }

    else {
      res.status(500).json({ "result": "resource cant updated successfully" });
    }
  }

  else {
    res.status(404).json({ "result": "data not found in database" });
  }
}



//delete controller

export const deleteNgo = async (req, res) => {
  var ngo = await ngoSchemaModel.findOne(req.body);
  console.log(ngo);
  if (ngo) {
    var delete_ngo = await ngoSchemaModel.deleteOne(req.body);
    if (delete_ngo) {
      await sendStatusEmail(ngo.email, ngo.name, "rejected");
      res.status(200).json({ "result": "ngo-deleted successfully" });

    } else {
      res.status(500).json({ "result": "resource cant deleyted successfully" });
    }
  }
  else {
    res.status(404).json({ "result": "ngo not found in database" });
  }
}

//to update role (ADMIN CRUD)
export const updateRole = async (req, res) => {
    try {
        const { email, newRole } = req.body;
        
        const updateResult = await ngoSchemaModel.updateOne(
            { email: email },
            { $set: { role: newRole } }
        );

        if (updateResult.matchedCount === 0) {
            return res.status(404).json({ "result": "User not found." });
        }
        
        if (updateResult.modifiedCount === 0) {
             return res.status(200).json({ "result": `Role for ${email} already set to ${newRole}.` });
        }

        res.status(200).json({ "result": `Role for ${email} updated to ${newRole} successfully.` });

    } catch (error) {
        console.error("Role update failed:", error);
        res.status(500).json({ "result": "An unexpected server error occurred during role update." });
    }
}

// Updated Login Function 
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Find the user by email (don't check password or status yet)
        const ngoList = await ngoSchemaModel.findOne({ email: email });

        if (!ngoList) {
            // User not found in the database
            console.log(`Login failed: User ${email} not found.`);
            return res.status(404).json({ "result": "Login failed: User not registered." });
        }

        // 2. Compare the plain text password with the stored HASHED password
        const passwordMatch = await bcrypt.compare(password, ngoList.password);

        if (!passwordMatch) {
            // Passwords do not match
            console.log(`Login failed for ${email}: Incorrect password.`);
            return res.status(401).json({ "result": "Login failed: Incorrect password." });
        }

        // 3. Check for Approval Status (status: 1)
        if (ngoList.status !== 1 && ngoList.role !== 'admin') {
            // If the user is not an admin AND status is not 1 (approved)
            console.log(`Login failed for ${email}: Account pending approval (Status: ${ngoList.status}).`);
            return res.status(403).json({ "result": "Login failed: Account is pending approval or blocked." });
        }

        // 4. Success: Generate Token and return user details
        const payload = { "subject": ngoList.email };
        // Use a persistent key, not a random one, for token verification
        const key = "your_secret_jwt_key"; 
        const token = jwt.sign(payload, key);
        
        // Return the full user object
        console.log(`Login successful for ${email} as role: ${ngoList.role}`);
        return res.status(200).json({ "token": token, "ngoList": ngoList });

    } catch (error) {
        console.error("Login attempt failed:", error);
        // This catch block handles server-side errors (like database connection issues)
        return res.status(500).json({ "result": "An unexpected server error occurred during login." });
    }
};
