// script.js
async function checkNumber() {
  const number = document.getElementById("phoneNumber").value.trim();
  const result = document.getElementById("result");
  const alertSound = document.getElementById("alertSound");

  if (number === "") {
    showResult("❌ Please enter a phone number", "error");
    return;
  }

  try {
    showResult("🔍 Checking number...", "loading");

    const response = await fetch("http://localhost:5000/check-number", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number })
    });

    const data = await response.json();

    if (data.status === "fake") {
      showResult(`⚠️ ${data.message}`, "fake");
      // Try to play alert sound
      alertSound.play().catch(e => console.log("Audio play failed:", e));
      showReportButton(number, true);
    } else if (data.status === "safe") {
      showResult(`✅ ${data.message}`, "safe");
      showReportButton(number, false);
    } else if (data.status === "invalid") {
      showResult(data.message, "error");
    } else {
      showResult("❌ Error checking number", "error");
    }
  } catch (error) {
    console.error("Fetch error:", error);
    showResult("❌ Server not reachable. Make sure backend is running! Run: npm start", "error");
  }
}

function showResult(message, type) {
  const result = document.getElementById("result");
  result.innerHTML = message;
  
  // Remove all classes
  result.className = "";
  
  // Add appropriate class
  result.classList.add(type);
}

function showReportButton(number, isAlreadyFake) {
  const existingButton = document.getElementById("reportButton");
  if (existingButton) {
    existingButton.remove();
  }

  if (isAlreadyFake) {
    // Don't show report button if already fake
    return;
  }

  const reportButton = document.createElement("button");
  reportButton.id = "reportButton";
  reportButton.textContent = "🚩 Report as Fake";
  reportButton.onclick = () => reportNumber(number);
  reportButton.style.marginTop = "10px";
  reportButton.style.backgroundColor = "#ff4444";
  
  const resultDiv = document.getElementById("result");
  resultDiv.parentNode.insertBefore(reportButton, resultDiv.nextSibling);
}

async function reportNumber(number) {
  const reason = prompt("Why are you reporting this number as fake? (Optional):");
  
  try {
    const response = await fetch("http://localhost:5000/report-number", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        number: number,
        reason: reason || "No reason provided"
      })
    });

    const data = await response.json();
    
    if (data.status === "success") {
      alert("✅ Number reported successfully as fake!");
      // Remove report button since it's now reported
      const reportButton = document.getElementById("reportButton");
      if (reportButton) {
        reportButton.remove();
      }
    } else {
      alert("❌ Failed to report number: " + data.message);
    }
  } catch (error) {
    console.error("Report error:", error);
    alert("❌ Error reporting number. Make sure server is running.");
  }
}

// Allow pressing Enter to check number
document.getElementById("phoneNumber").addEventListener("keypress", function(event) {
  if (event.key === "Enter") {
    checkNumber();
  }
});

// Add some example numbers for quick testing
function addExampleNumbers() {
  const examples = [
    "+14155550123", // Fake
    "+15551234567", // Fake
    "+12345678901"  // Safe (example)
  ];

  const container = document.querySelector('.container');
  const quickTestDiv = document.createElement('div');
  quickTestDiv.className = 'quick-test';
  quickTestDiv.innerHTML = `
    <h3>🎯 Quick Test Examples:</h3>
    <div class="example-buttons">
      <button onclick="testNumber('+14155550123')" class="example-btn fake">Test Fake: +14155550123</button>
      <button onclick="testNumber('+15551234567')" class="example-btn fake">Test Fake: +15551234567</button>
      <button onclick="testNumber('+12345678901')" class="example-btn safe">Test Safe: +12345678901</button>
    </div>
  `;
  
  container.appendChild(quickTestDiv);
}

function testNumber(number) {
  document.getElementById('phoneNumber').value = number;
  checkNumber();
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
  addExampleNumbers();
});