import BranchForm from './BranchForm';

export default function CreateBranch({ onBack, onSaved }) {
  return <BranchForm mode="create" onBack={onBack} onSaved={onSaved} />;
}
