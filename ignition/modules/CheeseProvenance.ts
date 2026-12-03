import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("CheeseModule", (m) => {
  const cheese = m.contract("CheeseProvenance");
  return { cheese };
});
