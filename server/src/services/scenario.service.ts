import { ScenarioModel } from '../models/Scenario.js';
import { SimulationModel } from '../models/Simulation.js';
import {
  calculateOwnership,
  calculateRegretAnalysis,
  type OwnershipInput,
} from '../modules/calculations/index.js';
import { Errors } from '../utils/AppError.js';

export async function createScenario(
  userId: string,
  input: {
    simulationId: string;
    scenarioName: string;
    notes?: string;
    kind?: 'custom' | 'optimistic' | 'realistic' | 'pessimistic';
    assumptions: OwnershipInput;
  }
) {
  const sim = await SimulationModel.findOne({ _id: input.simulationId, userId }).select('_id');
  if (!sim) {
    throw Errors.notFound('Parent simulation not found.');
  }

  const results = calculateOwnership(input.assumptions);
  const regretAnalysis = calculateRegretAnalysis({
    ownershipInput: input.assumptions,
    ownershipResult: results,
  });

  return ScenarioModel.create({
    userId,
    simulationId: sim._id,
    scenarioName: input.scenarioName,
    notes: input.notes,
    kind: input.kind ?? 'custom',
    assumptions: input.assumptions,
    results,
    regretAnalysis,
  });
}

export async function listScenariosBySimulation(userId: string, simulationId: string) {
  const sim = await SimulationModel.findOne({ _id: simulationId, userId }).select('_id');
  if (!sim) {
    throw Errors.notFound('Simulation not found.');
  }
  return ScenarioModel.find({ userId, simulationId }).sort({ createdAt: 1 }).lean();
}

export async function updateScenario(
  userId: string,
  id: string,
  updates: { scenarioName?: string; notes?: string; assumptions?: OwnershipInput }
) {
  const scenario = await ScenarioModel.findOne({ _id: id, userId });
  if (!scenario) throw Errors.notFound('Scenario not found.');

  if (updates.scenarioName !== undefined) scenario.scenarioName = updates.scenarioName;
  if (updates.notes !== undefined) scenario.notes = updates.notes;
  if (updates.assumptions) {
    scenario.assumptions = updates.assumptions;
    scenario.results = calculateOwnership(updates.assumptions);
    scenario.regretAnalysis = calculateRegretAnalysis({
      ownershipInput: updates.assumptions,
      ownershipResult: scenario.results,
    });
  }

  await scenario.save();
  return scenario;
}

export async function deleteScenario(userId: string, id: string) {
  const deleted = await ScenarioModel.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw Errors.notFound('Scenario not found.');
  return { deleted: true, id };
}
