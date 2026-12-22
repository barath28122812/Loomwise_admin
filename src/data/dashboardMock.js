const distributors = [
  { id: 'bltiwd', name: 'bltiwd' },
  { id: 'j-geyer', name: 'J Geyer Advertising' },
  { id: 'email-retest', name: 'Email Retest Distributor' },
  { id: 'emailflow-qa', name: 'EmailFlow QA Distributor' },
  { id: 'justice-league', name: 'Justice League Enterprise' },
  { id: 'mission-impossible', name: 'Mission Impossible Exports' },
  { id: 'leroy-business', name: 'Leroy Business Group' },
  { id: 'summit-group', name: 'Summit Group' },
  { id: 'golden-loom', name: 'Golden Loom Apparel' },
  { id: 'atlantic-stitch', name: 'Atlantic Stitch Apparel' },
];

export const DASHBOARD_MOCK_RESPONSE = {
  kpis: {
    designRequests: 250,
    designsDelivered: 149,
    ordersPlaced: 644,
    revenue: 564903.22,
  },
  designsPending: {
    pending: 40,
    total: 250,
    breakdown: [
      { key: 'unassigned', name: 'Design Requests with no Assigned Designer', value: 40, color: '#FACC15' },
      { key: 'assigned', name: 'Design Requests with Assigned Designer', value: 210, color: '#818CF8' },
    ],
  },
  delayedShipments: {
    totalDelayed: 115,
    totalShipments: 214,
    breakdown: [
      { key: '1-day', name: 'Delay by 1 day', value: 12, color: '#FACC15' },
      { key: '2-days', name: 'Delay by 2 days', value: 18, color: '#F97316' },
      { key: '3-6-days', name: 'Delay by 3–6 days', value: 30, color: '#22C7E8' },
      { key: '7-plus-days', name: 'Delay by 7+ days', value: 55, color: '#EC4899' },
    ],
  },
  funnel: {
    distributors,
    stages: [
      { key: 'design-request', name: 'Design Request', value: 250, color: '#FACC15' },
      { key: 'mockup-delivered', name: 'Mockup Delivered', value: 138, color: '#F97316' },
      { key: 'quote-created', name: 'Quote Created', value: 845, color: '#8DDCF0' },
      { key: 'ordered', name: 'Ordered', value: 644, color: '#60A5FA' },
      { key: 'production-completed', name: 'Production Completed', value: 139, color: '#A855F7' },
      { key: 'packed', name: 'Packed', value: 121, color: '#0891B2' },
      { key: 'shipped', name: 'Shipped', value: 116, color: '#EC4899' },
      { key: 'invoiced', name: 'Invoiced', value: 82, color: '#4ADE80' },
    ],
    byDistributor: {
      bltiwd: [18, 12, 42, 31, 12, 10, 9, 7],
      'j-geyer': [15, 9, 38, 29, 11, 9, 8, 6],
    },
  },
  topDistributors: {
    byDesignRequests: [
      { name: 'bltiwd', value: 87 },
      { name: 'J Geyer Advertising', value: 15 },
      { name: 'Email Retest Distributor', value: 13 },
      { name: 'EmailFlow QA Distributor', value: 9 },
      { name: 'Justice League Enterprise', value: 8 },
      { name: 'Mission Impossible Exports', value: 7 },
      { name: 'Leroy Business Group', value: 6 },
      { name: 'Summit Group', value: 5 },
      { name: 'Golden Loom Apparel', value: 4 },
      { name: 'Atlantic Stitch Apparel', value: 3 },
    ],
    byOrdersPlaced: [
      { name: 'bltiwd', value: 359 },
      { name: 'J Geyer Advertising', value: 79 },
      { name: 'Email Retest Distributor', value: 23 },
      { name: 'Mission Impossible Exports', value: 19 },
      { name: 'Justice League Enterprise', value: 17 },
      { name: 'EmailFlow QA Distributor', value: 16 },
      { name: 'Golden Loom Apparel', value: 12 },
      { name: 'Summit Group', value: 10 },
      { name: 'Leroy Business Group', value: 9 },
      { name: 'Atlantic Stitch Apparel', value: 7 },
    ],
    byRevenue: [
      { name: 'bltiwd', value: 202438.71 },
      { name: 'J Geyer Advertising', value: 78337.99 },
      { name: 'Email Retest Distributor', value: 30421.36 },
      { name: 'Leroy Business Group', value: 22519.67 },
      { name: 'Justice League Enterprise', value: 19251.14 },
      { name: 'Mission Impossible Exports', value: 17390.83 },
      { name: 'EmailFlow QA Distributor', value: 15840.38 },
      { name: 'Summit Group', value: 12004.42 },
      { name: 'Golden Loom Apparel', value: 9801.23 },
      { name: 'Atlantic Stitch Apparel', value: 8765.11 },
    ],
  },
};

export function fetchDashboardMock(filters) {
  return new Promise((resolve) => {
    setTimeout(() => resolve({
      ...DASHBOARD_MOCK_RESPONSE,
      request: { ...filters },
    }), 400);
  });
}
