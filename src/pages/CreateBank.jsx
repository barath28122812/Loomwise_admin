import BankForm from './BankForm';

export default function CreateBank({ onBack, onSaved }) {
  return <BankForm mode="create" onBack={onBack} onSaved={onSaved} />;
}
