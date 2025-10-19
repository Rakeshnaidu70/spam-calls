import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";

const app = express();
app.use(cors());
app.use(express.json());

// File to store fake numbers (instead of MongoDB)
const FAKE_NUMBERS_FILE = './fakeNumbers.json';

// Initialize fake numbers file with some examples
function initializeFakeNumbers() {
  if (!fs.existsSync(FAKE_NUMBERS_FILE)) {
    const defaultFakeNumbers = [
      "+14155550123",
      "+919999999999", 
      "+12025550123",
      "+15551234567",
      "+447911123456",
      "+18005551234",
      "+4915123456789"
    ];
    
    fs.writeFileSync(FAKE_NUMBERS_FILE, JSON.stringify(defaultFakeNumbers, null, 2));
    console.log("✅ Fake numbers file created with default numbers");
  }
}

// Read fake numbers from file
function readFakeNumbers() {
  try {
    if (fs.existsSync(FAKE_NUMBERS_FILE)) {
      const data = fs.readFileSync(FAKE_NUMBERS_FILE, 'utf8');
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error("Error reading fake numbers:", error);
    return [];
  }
}

// Add a number to fake numbers list
function addFakeNumber(number) {
  try {
    const fakeNumbers = readFakeNumbers();
    if (!fakeNumbers.includes(number)) {
      fakeNumbers.push(number);
      fs.writeFileSync(FAKE_NUMBERS_FILE, JSON.stringify(fakeNumbers, null, 2));
      console.log(`✅ Added ${number} to fake numbers list`);
    }
    return true;
  } catch (error) {
    console.error("Error adding fake number:", error);
    return false;
  }
}

// Validation function
function validatePhoneNumber(number) {
  // Remove any non-digit characters except +
  const cleaned = number.trim().replace(/[^\d+]/g, '');
  
  // Check if it's empty
  if (!cleaned) {
    return { isValid: false, message: "❌ Please enter a phone number" };
  }
  
  // Check if it has at least 10 digits (excluding country code)
  const digitCount = cleaned.replace(/\D/g, '').length;
  if (digitCount < 10) {
    return { isValid: false, message: "❌ Phone number must have at least 10 digits" };
  }
  
  // Basic format validation
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  if (!phoneRegex.test(cleaned)) {
    return { isValid: false, message: "❌ Invalid phone number format" };
  }
  
  return { isValid: true, message: "✅ Valid phone number format", cleaned };
}

// Check number endpoint
app.post("/check-number", async (req, res) => {
  try {
    const { number } = req.body;

    if (!number) {
      return res.status(400).json({ 
        status: "error", 
        message: "Number is required" 
      });
    }

    // Validate phone number
    const validation = validatePhoneNumber(number);
    if (!validation.isValid) {
      return res.json({
        status: "invalid",
        message: validation.message
      });
    }

    // Check if number is in fake numbers list
    const fakeNumbers = readFakeNumbers();
    const isFake = fakeNumbers.includes(validation.cleaned);
    
    if (isFake) {
      return res.json({
        status: "fake",
        message: "⚠️ This number is reported as fake/spam!",
        number: validation.cleaned
      });
    } else {
      return res.json({
        status: "safe", 
        message: "✅ This number appears to be safe",
        number: validation.cleaned
      });
    }

  } catch (error) {
    console.error("Error checking number:", error);
    res.status(500).json({ 
      status: "error", 
      message: "Server error while checking number" 
    });
  }
});

// Report number endpoint
app.post("/report-number", async (req, res) => {
  try {
    const { number, reason } = req.body;

    if (!number) {
      return res.status(400).json({ 
        status: "error", 
        message: "Number is required" 
      });
    }

    const validation = validatePhoneNumber(number);
    if (!validation.isValid) {
      return res.json({
        status: "error",
        message: validation.message
      });
    }

    // Add to fake numbers
    const success = addFakeNumber(validation.cleaned);

    if (success) {
      res.json({
        status: "success",
        message: "✅ Number reported successfully as fake"
      });
    } else {
      res.status(500).json({
        status: "error",
        message: "Failed to report number"
      });
    }

  } catch (error) {
    console.error("Error reporting number:", error);
    res.status(500).json({ 
      status: "error", 
      message: "Server error while reporting number" 
    });
  }
});

// Get all fake numbers (for debugging)
app.get("/fake-numbers", (req, res) => {
  try {
    const fakeNumbers = readFakeNumbers();
    res.json({
      count: fakeNumbers.length,
      numbers: fakeNumbers
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch fake numbers" });
  }
});

// Reset fake numbers (for testing)
app.post("/reset-fake-numbers", (req, res) => {
  try {
    initializeFakeNumbers();
    res.json({ message: "✅ Fake numbers reset to default" });
  } catch (error) {
    res.status(500).json({ error: "Failed to reset fake numbers" });
  }
});

// Default route
app.get("/", (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Fake Call Detector API</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 40px; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          .container { 
            max-width: 800px; 
            margin: 0 auto; 
            background: white;
            color: #333;
            padding: 30px;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
          }
          .endpoint { 
            background: #f5f5f5; 
            padding: 15px; 
            margin: 10px 0; 
            border-radius: 5px; 
            border-left: 4px solid #007bff;
          }
          h1 { color: #333; }
          .status { 
            padding: 10px; 
            border-radius: 5px; 
            margin: 10px 0;
            font-weight: bold;
          }
          .success { background: #d4edda; color: #155724; }
          .info { background: #d1ecf1; color: #0c5460; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>🚀 Fake Call Detector API</h1>
          <div class="status success">✅ API is running successfully!</div>
          <div class="status info">📁 Using JSON file storage (No MongoDB required)</div>
          
          <div class="endpoint">
            <strong>POST /check-number</strong><br>
            Check if a phone number is fake or safe<br>
            <em>Body: {"number": "+1234567890"}</em>
          </div>
          
          <div class="endpoint">
            <strong>POST /report-number</strong><br>
            Report a fake phone number<br>
            <em>Body: {"number": "+1234567890", "reason": "optional"}</em>
          </div>
          
          <div class="endpoint">
            <strong>GET /fake-numbers</strong><br>
            Get all reported fake numbers
          </div>

          <div class="endpoint">
            <strong>POST /reset-fake-numbers</strong><br>
            Reset to default fake numbers (for testing)
          </div>

          <div style="margin-top: 20px; padding: 15px; background: #e7f3ff; border-radius: 5px;">
            <strong>💡 Quick Test:</strong><br>
            Try these numbers: +14155550123 (fake), +15551234567 (fake), or any valid number (safe)
          </div>
        </div>
      </body>
    </html>
  `);
});

// Initialize and start server
const PORT = process.env.PORT || 5000;

function startServer() {
  initializeFakeNumbers();

  const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📱 Fake Call Detector API ready!`);
    console.log(`🔗 Access at: http://localhost:${PORT}`);
    console.log(`💾 Using JSON file storage (no MongoDB required)`);
    console.log(`\n📞 Try these test numbers:`);
    console.log(`   Fake: +14155550123, +919999999999`);
    console.log(`   Safe: Any valid 10+ digit number`);
  });

  // Graceful error handling (e.g., port already in use)
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Please free the port or set a different PORT environment variable.`);
      process.exit(1);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
}

startServer();