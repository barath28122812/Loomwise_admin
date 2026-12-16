import './PageHeader.css'

export default function PageHeader({ title, badge, actions }) {
  return (
    <div className="page-header">
      <div className="page-header__title-wrap">
        <h1 className="page-header__title">{title}</h1>
        {badge != null && <span className="page-header__badge">{badge}</span>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  )
}
