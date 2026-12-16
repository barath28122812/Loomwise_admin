import PageHeader from '../components/PageHeader'

export default function PlaceholderPage({ title, message = 'This section is ready for implementation.' }) {
  return (
    <div>
      <PageHeader title={title} />
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 20, color: '#64748b' }}>
        {message}
      </div>
    </div>
  )
}
