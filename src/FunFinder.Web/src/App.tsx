import { Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Header from './components/Header';
import DiscoverPage from './pages/DiscoverPage';
import ItemDetailPage from './pages/ItemDetailPage';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<DiscoverPage />} />
        <Route path="/items/:id" element={<ItemDetailPage />} />
        <Route
          path="*"
          element={
            <main className="wrap">
              <div className="card state">Page not found.</div>
            </main>
          }
        />
      </Routes>
      <Footer />
    </>
  );
}
