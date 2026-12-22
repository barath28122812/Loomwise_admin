import { DISTRIBUTORS } from './distributors.js';

export const MOCK_DISTRIBUTORS = DISTRIBUTORS.map((distributor) => ({
  ...distributor,
  email: distributor.email || '',
  pocs: distributor.pocs?.length
    ? distributor.pocs
    : [{ id: `${distributor.id}-poc`, name: distributor.name, email: distributor.email || '' }],
}));

export const MOCK_CS_EXECUTIVES = [
  { id: 'salesrep@yzcalo.com', name: 'Sale Rep', email: 'salesrep@yzcalo.com' },
  { id: 'ajith.cj@aaludra.com', name: 'Ajith CJ', email: 'ajith.cj@aaludra.com' },
  { id: 'csexecutive@olipii.com', name: 'emailtest CS', email: 'csexecutive@olipii.com' },
  { id: 'ezhilarasi@ooynib.com', name: 'test admin', email: 'ezhilarasi@ooynib.com' },
  { id: 'newcs@gmaill.com', name: 'New CS', email: 'newcs@gmaill.com' },
  { id: 'jack.sparrow-cs@sparkpolo.com', name: 'Jack Sparrow', email: 'jack.sparrow-cs@sparkpolo.com' },
  { id: 'ragul.g@aaludra.com', name: 'Adams John', email: 'ragul.g@aaludra.com' },
  { id: 'bharath@ozsaip.com', name: 'Bharath A', email: 'bharath@ozsaip.com' },
  { id: 'harikrishnan.r@aaludra.com', name: 'Harikrishnan RD', email: 'harikrishnan.r@aaludra.com' },
  { id: 'support@aaludra.com', name: 'Aaludra Support', email: 'support@aaludra.com' },
  { id: 'indrazith.m@aaludra.com', name: 'Indrazith M', email: 'indrazith.m@aaludra.com' },
];

export const MOCK_PRODUCTS = ['T-Shirt', 'Shirt', 'Polo', 'Hoodie'];
export const MOCK_PROJECT_TYPES = ['Test', 'Services', 'Products'];
