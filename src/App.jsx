import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Outing from './pages/Outing';
import Facility from './pages/Facility';
import LifeGuide from './pages/LifeGuide';
import Survey from './pages/Survey';
import Bedding from './pages/Bedding';
import Suggestions from './pages/Suggestions';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="outing" element={<Outing />} />
          <Route path="facility" element={<Facility />} />
          <Route path="life" element={<LifeGuide />} />
          <Route path="survey" element={<Survey />} />
          <Route path="bedding" element={<Bedding />} />
          <Route path="suggestions" element={<Suggestions />} />
          {/* 없는 주소는 빈 화면 대신 홈으로 이동 */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
