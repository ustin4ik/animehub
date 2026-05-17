function AdminAlerts({ error, success }) {
  return (
    <>
      {error ? <p className="admin-alert admin-alert-error">{error}</p> : null}
      {success ? <p className="admin-alert admin-alert-success">{success}</p> : null}
    </>
  )
}

export default AdminAlerts
