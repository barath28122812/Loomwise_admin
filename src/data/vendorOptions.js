// Shared vendor list used by Purchase Order and Purchase Payment flows.
// "Golden Loom Apparel Co." appears twice on purpose — keep both with different IDs.
export const VENDOR_OPTIONS = [
  { id: 'vendor-branday', name: 'Branday' },
  { id: 'vendor-amanda-fischer', name: 'Amanda Fischer' },
  { id: 'vendor-vendordemo', name: 'VendorDemo' },
  { id: 'vendor-tiruppur-exporter', name: 'Tiruppur exporter' },
  { id: 'vendor-new-vendor', name: 'New Vendor' },
  { id: 'vendor-spider-enterprise-private-limited', name: 'Spider Enterprise Private Limited' },
  { id: 'vendor-rocky-apparels-private-limited', name: 'Rocky Apparels Private Limited' },
  { id: 'vendor-paperkraft-limited', name: 'Paperkraft Limited' },
  { id: 'vendor-xoro', name: 'XORO' },
  { id: 'vendor-taxaba', name: 'Taxaba' },
  { id: 'vendor-binofip', name: 'Binofip' },
  { id: 'vendor-luxefabric-apparel-industries-inc', name: 'LuxeFabric Apparel Industries Inc.' },
  { id: 'vendor-titanthread-apparel-co', name: 'TitanThread Apparel Co.' },
  { id: 'vendor-vertexwear-apparel-manufacturing-inc', name: 'VertexWear Apparel Manufacturing Inc.' },
  { id: 'vendor-ironstitch-apparel-industries-llc', name: 'IronStitch Apparel Industries LLC' },
  { id: 'vendor-skythread-apparel-solutions-inc', name: 'SkyThread Apparel Solutions Inc.' },
  { id: 'vendor-bluepeak-textile-manufacturing-llc', name: 'BluePeak Textile Manufacturing LLC' },
  { id: 'vendor-redstone-apparel-manufacturing-inc', name: 'RedStone Apparel Manufacturing Inc.' },
  { id: 'vendor-peakline-garment-manufacturing-llc', name: 'PeakLine Garment Manufacturing LLC' },
  { id: 'vendor-everfit-apparel-manufacturing-corp', name: 'EverFit Apparel Manufacturing Corp.' },
  { id: 'vendor-urbanweave-clothing-manufacturing-llc', name: 'UrbanWeave Clothing Manufacturing LLC' },
  { id: 'vendor-tech-innovators-ltd', name: 'Tech Innovators Ltd' },
  { id: 'vendor-global-manufacturing-solutions-llcs', name: 'Global Manufacturing Solutions LLCs' },
  { id: 'vendor-golden-loom-apparel-co-1', name: 'Golden Loom Apparel Co.' },
  { id: 'vendor-golden-loom-apparel-co-2', name: 'Golden Loom Apparel Co.' },
  { id: 'vendor-silverthread-garments-llc', name: 'SilverThread Garments LLC' },
  { id: 'vendor-atlantic-stitch-apparel-inc', name: 'Atlantic Stitch Apparel Inc.' },
  { id: 'vendor-create-flow', name: 'Create flow' },
  { id: 'vendor-direct-approve', name: 'Direct Approve' },
];

export const VENDOR_DROPDOWN_OPTIONS = VENDOR_OPTIONS.map((v) => ({
  value: v.id,
  label: v.name,
  name: v.name,
}));

export function getVendorById(id) {
  return VENDOR_OPTIONS.find((v) => v.id === id) || null;
}

export function getVendorNameById(id) {
  return getVendorById(id)?.name || '';
}
