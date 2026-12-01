import Nav from '../features/shared/components/Nav'
import { Outlet } from 'react-router'

const AppLayout = () => {
  return (
    <div className="min-h-screen bg-cream">
        <Nav/>
        <main>
            <Outlet/>
        </main>
    </div>
  )
}

export default AppLayout