/**
 * Quick test script for Benchmark "TGS Resource Downloads" Delete + Re-Add automation flow.
 *
 * Usage:
 *   node backend/scripts/testBenchmarkResourceSync.js your-email@company.com
 *
 * Tests 2 DIFFERENT resource downloads with the SAME email (simulating Case Study A then Whitepaper B)
 * so you can verify both emails arrive from Benchmark Automation!
 */
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });
const BenchmarkService = require('../src/services/benchmarkService');

async function runTest() {
    const testEmail = process.argv[2] || 'info@tgstechinfo.com';

    console.log('=== Benchmark Resource Download Sync Test ===');
    console.log('API Key configured:', BenchmarkService.isConfigured());
    console.log('Trigger List ID:', process.env.BENCHMARK_LIST_ID_RESOURCES || '(MISSING)');
    console.log('Automation Active Flag:', process.env.BENCHMARK_RESOURCE_EMAIL_ACTIVE || 'false');
    console.log('Test Email:', testEmail);

    if (!BenchmarkService.isConfigured() || !process.env.BENCHMARK_LIST_ID_RESOURCES) {
        console.error('\n❌ Set BENCHMARK_API_KEY and BENCHMARK_LIST_ID_RESOURCES in backend/.env first.');
        process.exit(1);
    }

    console.log('\n1️⃣  Fetching Benchmark lists...');
    const lists = await BenchmarkService.getContactLists();
    console.log('Lists API success:', lists.success, lists.error || '');

    console.log('\n2️⃣  Test Download #1 (Case Study)...');
    const res1 = await BenchmarkService.syncResourceLead({
        email: testEmail,
        name: 'Test User',
        resourceType: 'Case Study',
        title: 'TEST #1 - Enterprise AI Case Study',
        downloadUrl: 'https://tgstechinfo.com/uploads/sample-case-study.pdf',
        company: 'TGS Test Co',
        jobTitle: 'Tester',
        forceReAdd: true
    });
    console.log('Result #1:', res1);

    console.log('\n⏳ Waiting 5 seconds before Test Download #2 (same email, different PDF)...');
    await new Promise(r => setTimeout(r, 5000));

    console.log('\n3️⃣  Test Download #2 (Whitepaper — tests Delete + Re-Add re-trigger)...');
    const res2 = await BenchmarkService.syncResourceLead({
        email: testEmail,
        name: 'Test User',
        resourceType: 'Whitepaper',
        title: 'TEST #2 - Cloud Security Whitepaper 2026',
        downloadUrl: 'https://tgstechinfo.com/uploads/sample-whitepaper.pdf',
        company: 'TGS Test Co',
        jobTitle: 'Tester',
        forceReAdd: true
    });
    console.log('Result #2:', res2);

    console.log('\n✅ Done! Check inbox for', testEmail, 'to verify whether BOTH Test #1 and Test #2 emails arrived from Benchmark.');
    process.exit(0);
}

runTest().catch(err => {
    console.error('❌ Test error:', err);
    process.exit(1);
});
