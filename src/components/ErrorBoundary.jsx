import { Component } from 'react'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Неизвестная ошибка',
    }
  }

  componentDidCatch(error, info) {
    console.error('UI error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="content-wrap" style={{ paddingTop: 96, paddingBottom: 48 }}>
          <h1 style={{ color: '#d4a74f', marginBottom: 12 }}>Ошибка интерфейса</h1>
          <p style={{ color: '#f0f0f0', marginBottom: 16 }}>{this.state.message}</p>
          <a href="/catalog" style={{ color: '#d4a74f' }}>
            Вернуться в каталог
          </a>
        </section>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
