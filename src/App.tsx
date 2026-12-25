import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Category from './pages/Category'
import EntryDetail from './pages/EntryDetail'
import { Tags, TagDetail, RelationDetail } from './pages/Tags'
import RelationNote from './pages/RelationNote'
import Year from './pages/Year'
import { Characters, CharacterDetail } from './pages/Characters'
import SettingDetail from './pages/SettingDetail'
import Login from './pages/Login'
import Admin from './pages/Admin'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/reading" element={<Category type="reading" />} />
          <Route path="/watching" element={<Category type="watching" />} />
          <Route path="/other" element={<Category type="other" />} />
          <Route path="/item/:id" element={<EntryDetail />} />
          <Route path="/tags" element={<Tags />} />
          <Route path="/tag/:tag" element={<TagDetail />} />
          <Route path="/relation/:relation" element={<RelationDetail />} />
          <Route path="/relation-note/:a/:b" element={<RelationNote />} />
          <Route path="/2027" element={<Year />} />
          <Route path="/characters" element={<Characters />} />
          <Route path="/character/:id" element={<CharacterDetail />} />
          <Route path="/setting/:id" element={<SettingDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
