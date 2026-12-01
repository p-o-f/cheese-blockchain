import './style.css'
import { ethers } from "ethers"

document.querySelector('#app').innerHTML = `
<div>
  <p id="output">Hello World!</p>
  <button id="button">Get Info</button>
</div>
`

async function getInfo() {
  let signer = null;
  let provider;
  provider = new ethers.BrowserProvider(window.ethereum);
  signer = await provider.getSigner();

  let abi;
  let contract;

  abi = [
    "function wheelCount() view returns (uint256)"
  ]
  // TODO: this is a temporary address to run locally. Eeman: once you deploy to sepolia you will need to change this
  contract = new ethers.Contract("0x5FbDB2315678afecb367f032d93F642f64180aa3", abi, provider)
  
  document.getElementById("output").textContent = await contract.wheelCount();
}

const button = document.getElementById("button");
button.addEventListener("click", getInfo);
