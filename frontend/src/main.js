import './style.css'
import { ethers } from "ethers"
import CheeseProvenance from "./CheeseProvenance.json" // IMPORTANT: This json file must be reuploaded if there are any changes to Cheese.sol, unless you can find a way to automate this.

// The following code is a simple HTML frontend that displays buttons
// inputs, and ui elements to interact with our cheese blockchain
document.querySelector('#app').innerHTML = `
<div class="background">
  <div class="container">
    <div class="reads">
      <h2>Read Data</h2>
      <p id="wheelCountOutput"></p>
      <button id="wheelCountButton">Get Wheel Count</button>

      <br> <br> <!-- patapim -->
      <div class="horiz-line"></div>
      <br> <br> <!-- patapim -->

      <label>Wheel ID: <input id="wheelId" type="number" value="1"></label>
      <p id="wheelOutput"></p>
      <button id="wheelButton">Get Wheel</button>

      <br> <br> <!-- patapim -->
      <div class="horiz-line"></div>
      <br> <br> <!-- patapim -->

      <label>History ID: <input id="historyId" type="number" value="1"></label>
      <p id="historyOutput"></p>
      <button id="historyButton">Get History</button>
    </div>

    <div class="vert-line"></div>

    <div class="writes">
    <h2>Write Data</h2>
    <h3>Grant Role</h3>
      <select id="role">
        <option>PRODUCER</option>
        <option>AGING</option>
        <option>INSPECTOR</option>
        <option>DISTRIBUTOR</option>
        <option>RETAILER</option>
      </select>
      <input id="account" type="text" placeholder="Account address">
      <button id="grantRoleButton">Grant Role</button>

      <br> <br> <!-- patapim -->
      <div class="horiz-line"></div>
      <br> <br> <!-- patapim -->

      <h3>Register Cheese</h3>
      <input id="origin" type="text" placeholder="Origin data">
      <button id="registerCheeseButton">Register Cheese</button>

      <br> <br>
      <div class="horiz-line"></div>
      <br> <br> <!-- patapim -->

      <h3>Update Status</h3>
      <label>Status ID: <input id="statusId" type="number" value="1"></label>
      <button id="updateStatusButton">Set Status Inspected</button>

      <br> <br>
      <div class="horiz-line"></div>
      <br> <br> <!-- patapim -->

      <h3>Record Inspection</h3>
      <label>Inspection ID: <input id="inspectionId" type="number" value="1"></label>
      <input id="certificateHash" type="text" placeholder="Certificate hash">
      <label><input id="approved" type="checkbox"> Approved</label>
      <button id="recordInspectionButton">Record Inspection</button>

      <br> <br>
      <div class="horiz-line"></div>
      <br> <br> <!-- patapim -->

      <h3>Transfer Custody</h3>
      <label>Transfer ID: <input id="transferId" type="number" value="1"></label>
      <input id="transferTo" type="text" placeholder="Address">
      <button id="transferCustodyButton">Transfer Custody</button>

      <br> <br>
      <div class="horiz-line"></div>
      <br> <br> <!-- patapim -->

      <h3>Submit Sensor Reading</h3>
      <label>Sensor ID: <input id="sensorId" type="number" value="1"></label>
      <input id="readingsHash" type="text" placeholder="Sensor readings">
      <label><input id="outOfRange" type="checkbox"> Out of range</label>
      <button id="submitSensorReadingButton">Submit Sensor Reading</button>
    </div>
  </div>
</div>
`

async function connection() {
  let signer = null;
  let provider;
  provider = new ethers.BrowserProvider(window.ethereum);
  signer = await provider.getSigner();

  let abi;
  let contract;

  abi = CheeseProvenance.abi;
  // TODO: this is a temporary address to run locally. Eeman: once you deploy to sepolia you will need to change this
  contract = new ethers.Contract("0x5FbDB2315678afecb367f032d93F642f64180aa3", abi, signer)

  return contract;
}

// GET - The following functions read data from our cheese blockchain. We read
// values that are already part of the blockchain and dont do additional processing.

// statuses that are listed as an enum in Cheese.sol
const statuses = ["Produced", "Aging", "Inspected", "Shipped", "Delivered"]

// wheelCount() -------------------------------------
async function viewWheelCount() {
  const contract = await connection();
  document.getElementById("wheelCountOutput").textContent = await contract.wheelCount();
}
const wheelCountButton = document.getElementById("wheelCountButton");
wheelCountButton.addEventListener("click", viewWheelCount);

// getWheel() -----------------------------------
async function viewWheel() {
  const contract = await connection();
  const wheelId = document.getElementById("wheelId").value;
  const wheel = await contract.getWheel(wheelId);
  const text = "<b>Holder:</b> " + wheel.holder + "<br>" +
                "<b>Status:</b> " + statuses[wheel.status] + "<br>" +
                "<b>Created:</b> " + new Date(Number(wheel.createdAt) * 1000).toLocaleString() + "<br>" +
                "<b>Updated:</b> " + new Date(Number(wheel.updatedAt) * 1000).toLocaleString() + "<br>" +
                "<b>Origin Hash:</b> " + wheel.originDataHash + "<br>" +
                "<b>Inspection Hash:</b> " + wheel.inspectionHash + "<br>" +
                "<b>Approved:</b> " + wheel.approved + "<br>";
  document.getElementById("wheelOutput").innerHTML = text;
}
const wheelButton = document.getElementById("wheelButton");
wheelButton.addEventListener("click", viewWheel);

// getHistory() ---------------------------------
async function viewHistory() {
  const contract = await connection();
  const historyId = document.getElementById("historyId").value;
  const history = await contract.getHistory(historyId);
  let text = "History of: " + historyId + "<br>";
  for (const record of history) {
    text += record.actor + " - " + statuses[record.status] + " - " + record.action + " - " + new Date(Number(record.timestamp) * 1000).toLocaleString() + "<br>";
  }
  document.getElementById("historyOutput").innerHTML = text;
}
const historyButton = document.getElementById("historyButton");
historyButton.addEventListener("click", viewHistory);

// POST - The following functions map directly to thr functions in Cheese.sol that
// write data to our blockchain. These functions simply call the function on the
// contract and we pass in values from standard HTML inputs.

//grantRole() ---------------------------------------
async function grantRole() {
  const contract = await connection();
  const role = document.getElementById("role").value;
  const account = document.getElementById("account").value;
  await contract.grantRole(ethers.id(role + "_ROLE"), account);
}
const grantRoleButton = document.getElementById("grantRoleButton");
grantRoleButton.addEventListener("click", grantRole);

// registerCheese() ------------------------------------
async function registerCheese() {
  const contract = await connection();
  const origin = document.getElementById("origin").value;
  await contract.registerCheese(ethers.id(origin));
}
const registerCheeseButton = document.getElementById("registerCheeseButton");
registerCheeseButton.addEventListener("click", registerCheese);

// updateStatus() ------------------------------------------
async function updateStatus() {
  const contract = await connection();
  const statusId = document.getElementById("statusId").value;
  await contract.updateStatus(statusId, 2);
}
const updateStatusButton = document.getElementById("updateStatusButton");
updateStatusButton.addEventListener("click", updateStatus);

// recordInspection() ------------------------------------
async function recordInspection() {
  const contract = await connection();
  const inspectionId = document.getElementById("inspectionId").value;
  const certificateHash = document.getElementById("certificateHash").value;
  const approved = document.getElementById("approved").checked;
  await contract.recordInspection(inspectionId, ethers.id(certificateHash), approved);
}
const recordInspectionButton = document.getElementById("recordInspectionButton");
recordInspectionButton.addEventListener("click", recordInspection);


// transferCustody() --------------------------------
async function transferCustody() {
  const contract = await connection();
  const transferId = document.getElementById("transferId").value;
  const transferTo = document.getElementById("transferTo").value;
  await contract.transferCustody(transferId, transferTo);
}
const transferCustodyButton = document.getElementById("transferCustodyButton");
transferCustodyButton.addEventListener("click", transferCustody);

// submitSensorReading() ----------------------------------------
async function submitSensorReading() {
  const contract = await connection();
  const sensorId = document.getElementById("sensorId").value;
  const readingsHash = document.getElementById("readingsHash").value;
  const outOfRange = document.getElementById("outOfRange").checked;
  await contract.submitSensorReading(sensorId, ethers.id(readingsHash), outOfRange);
}
const submitSensorReadingButton = document.getElementById("submitSensorReadingButton");
submitSensorReadingButton.addEventListener("click", submitSensorReading);

// This function is simply for styling and adds cheese holes to the background

let circles = [
  {"left": "10%", "top": "20%", "size": "75px"},
  {"left": "50%", "top": "50%", "size": "100px"},
  {"left": "80%", "top": "30%", "size": "85px"},
  {"left": "20%", "top": "70%", "size": "67px"},
  {"left": "70%", "top": "80%", "size": "40px"},
  {"left": "30%", "top": "40%", "size": "50px"},
  {"left": "90%", "top": "60%", "size": "70px"},
];

for (const circ of circles) {
  const circle = document.createElement("div");
  circle.className = "circle";
  const element = document.body;
  circle.style.left = circ.left;
  circle.style.top = circ.top;
  const size = circ.size;
  circle.style.width = size;
  circle.style.height = size;

  element.appendChild(circle);
}

