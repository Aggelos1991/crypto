import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Scanner from './pages/Scanner'
import Backtest from './pages/Backtest'
import Portfolio from './pages/Portfolio'

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Scanner />} />
          <Route path="/backtest" element={<Backtest />} />
          <Route path="/backtest/:symbol" element={<Backtest />} />
          <Route path="/portfolio" element={<Portfolio />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App
