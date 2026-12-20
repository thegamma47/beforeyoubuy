import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';

const app = createApp();

const sampleSimulation = {
  productName: 'MacBook Air M3',
  category: 'laptops',
  brand: 'Apple',
  purchasePrice: 99900,
  ownershipDurationYears: 3,
  usefulLifespanYears: 5,
  status: 'saved',
  runningExpenses: {
    electricity: {
      enabled: true,
      wattageWatts: 45,
      dailyUsageHours: 7,
      pricePerKwh: 8,
      daysPerWeek: 6,
    },
    monthlyMaintenance: { enabled: false, amount: 0 },
    annualMaintenance: { enabled: true, amount: 1500 },
    repairs: { enabled: true, amount: 2500 },
    accessories: { enabled: true, amount: 5000 },
    consumables: { enabled: false, amount: 0 },
    insurance: { enabled: true, amount: 6000 },
    otherRecurring: { enabled: false, amount: 0 },
    financing: {
      enabled: false,
      downPayment: 99900,
      annualInterestRate: 0,
      loanDurationMonths: 0,
      processingFee: 0,
    },
  },
  depreciationInfo: {
    model: 'straight_line',
    annualDepreciationRate: 18,
    resalePercent: 45,
    annualInflationRate: 6,
    adjustForInflation: false,
  },
  usageInfo: {
    daysPerWeek: 6,
    hoursPerDay: 7,
    frequencyMode: 'daily',
  },
};

describe('BeforeYouBuy REST API integration', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await connectDatabase('');
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db!.collections();
    for (const col of collections) {
      await col.deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('serves health check and stateless calculation endpoints without auth', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.data.status).toBe('ok');

    const own = await request(app).post('/api/calculations/ownership').send(sampleSimulation);
    expect(own.status).toBe(200);
    expect(own.body.data.result.breakdown.estimatedResaleValue).toBe(44955);
    expect(own.body.data.regret.overallScore).toBeGreaterThanOrEqual(0);

    const elec = await request(app)
      .post('/api/calculations/electricity')
      .send({
        appliances: [
          { name: 'AC', wattageWatts: 1500, dailyUsageHours: 6, daysPerMonth: 30, pricePerKwh: 8 },
        ],
      });
    expect(elec.status).toBe(200);
    expect(elec.body.data.totalMonthlyCost).toBe(2160);
  });

  it('runs complete user journey: auth, simulation, scenario, share, purchase, expense, dashboard & ownership isolation', async () => {
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    // 1. Register user A
    const regA = await agentA.post('/api/auth/register').send({
      name: 'Arjun Mehta',
      email: 'arjun@example.com',
      password: 'Password123!',
    });
    expect(regA.status).toBe(201);
    expect(regA.body.data.user.email).toBe('arjun@example.com');
    expect(regA.body.data.user.passwordHash).toBeUndefined();

    // Reject duplicate email
    const dup = await agentA.post('/api/auth/register').send({
      name: 'Arjun Dup',
      email: 'arjun@example.com',
      password: 'Password123!',
    });
    expect(dup.status).toBe(409);

    // 2. Register user B for isolation check
    await agentB.post('/api/auth/register').send({
      name: 'Priya Sharma',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    // 3. Unauthenticated request is rejected
    const unauth = await request(app).get('/api/simulations');
    expect(unauth.status).toBe(401);

    // 4. Create simulation as User A
    const created = await agentA.post('/api/simulations').send(sampleSimulation);
    expect(created.status).toBe(201);
    const simId = created.body.data._id;
    expect(created.body.data.calculatedResults.breakdown.totalOwnershipCost).toBeGreaterThan(0);

    // 5. User B cannot access or delete User A's simulation
    const bGet = await agentB.get(`/api/simulations/${simId}`);
    expect(bGet.status).toBe(404);
    const bDel = await agentB.delete(`/api/simulations/${simId}`);
    expect(bDel.status).toBe(404);

    // 6. Create comparison scenario
    const scen = await agentA.post('/api/scenarios').send({
      simulationId: simId,
      scenarioName: 'Budget Alternative',
      assumptions: { ...sampleSimulation, purchasePrice: 65000 },
    });
    expect(scen.status).toBe(201);
    expect(scen.body.data.results.breakdown.totalOwnershipCost).toBeLessThan(
      created.body.data.calculatedResults.breakdown.totalOwnershipCost
    );

    const scenList = await agentA.get(`/api/scenarios/${simId}`);
    expect(scenList.status).toBe(200);
    expect(scenList.body.data).toHaveLength(1);

    // 7. Enable & fetch public share link (no private user info), then revoke
    const shareOn = await agentA.post(`/api/simulations/${simId}/share`);
    expect(shareOn.status).toBe(200);
    const shareId = shareOn.body.data.shareId;

    const pub = await request(app).get(`/api/simulations/shared/${shareId}`);
    expect(pub.status).toBe(200);
    expect(pub.body.data.productName).toBe('MacBook Air M3');
    expect(pub.body.data.userId).toBeUndefined();

    await agentA.delete(`/api/simulations/${simId}/share`);
    const pubAfter = await request(app).get(`/api/simulations/shared/${shareId}`);
    expect(pubAfter.status).toBe(404);

    // 8. Convert simulation to purchase & log expenses
    const purchaseRes = await agentA.post('/api/purchases').send({
      simulationId: simId,
      productName: 'MacBook Air M3',
      category: 'laptops',
      actualPurchasePrice: 97900,
    });
    expect(purchaseRes.status).toBe(201);
    const purchaseId = purchaseRes.body.data._id;

    const expRes = await agentA.post('/api/expenses').send({
      purchaseId,
      name: 'USB-C Dock & Sleeve',
      category: 'accessories',
      amount: 4200,
      isUnexpected: false,
    });
    expect(expRes.status).toBe(201);

    const maintRes = await agentA.post('/api/purchases/maintenance').send({
      purchaseId,
      maintenanceType: 'Thermal & Dust Cleaning',
      amount: 1200,
      nextDueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
    expect(maintRes.status).toBe(201);

    const pDetail = await agentA.get(`/api/purchases/${purchaseId}`);
    expect(pDetail.status).toBe(200);
    expect(pDetail.body.data.summary.trackedExpenses).toBe(4200);
    expect(pDetail.body.data.maintenance).toHaveLength(1);

    // 9. Dashboard overview aggregates real DB data
    const dash = await agentA.get('/api/dashboard/overview');
    expect(dash.status).toBe(200);
    expect(dash.body.data.metrics.totalSimulations).toBe(1);
    expect(dash.body.data.metrics.totalActualExpensesTracked).toBe(4200);
    expect(dash.body.data.metrics.activeOwnershipTrackers).toBe(1);
    expect(dash.body.data.upcomingMaintenance).toHaveLength(1);

    // 10. Logout clears cookie
    await agentA.post('/api/auth/logout');
    const meAfter = await agentA.get('/api/auth/me');
    expect(meAfter.status).toBe(401);
  });

  it('rejects malformed payloads with structured Zod validation errors', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
