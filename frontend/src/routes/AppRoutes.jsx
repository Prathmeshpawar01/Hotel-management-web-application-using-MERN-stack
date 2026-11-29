import { Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import Home from '../pages/Home';
import About from '../pages/About';
import Menu from '../pages/Menu';
import Rooms from '../pages/Rooms';
import RoomDetail from '../pages/RoomDetail';
import Services from '../pages/Services';
import ServiceDetail from '../pages/ServiceDetail';
import FoodItemDetail from '../pages/FoodItemDetail';
import Cart from '../pages/orders/Cart';
import Checkout from '../pages/orders/Checkout';
import MyOrders from '../pages/orders/MyOrders';
import OrderDetail from '../pages/orders/OrderDetail';
import CateringRequest from '../pages/catering/CateringRequest';
import MyCatering from '../pages/catering/MyCatering';
import CateringDetail from '../pages/catering/CateringDetail';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import Account from '../pages/account/Account';
import MyBookings from '../pages/account/MyBookings';
import BookingDetail from '../pages/account/BookingDetail';
import AdminLayout from '../layouts/AdminLayout';
import AdminOverview from '../pages/admin/AdminOverview';
import AdminBookings from '../pages/admin/AdminBookings';
import AdminOrders from '../pages/admin/AdminOrders';
import AdminCatering from '../pages/admin/AdminCatering';
import AdminPayments from '../pages/admin/AdminPayments';
import AdminRooms from '../pages/admin/AdminRooms';
import AdminMenu from '../pages/admin/AdminMenu';
import AdminServices from '../pages/admin/AdminServices';
import AdminCustomers from '../pages/admin/AdminCustomers';
import AdminReviews from '../pages/admin/AdminReviews';
import AdminHotel from '../pages/admin/AdminHotel';
import MyReviews from '../pages/account/MyReviews';
import NotFound from '../pages/NotFound';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* Public pages */}
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="menu" element={<Menu />} />
        <Route path="menu/:id" element={<FoodItemDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="rooms" element={<Rooms />} />
        <Route path="rooms/:id" element={<RoomDetail />} />
        <Route path="services" element={<Services />} />
        <Route path="services/:slug" element={<ServiceDetail />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* Logged-in customers and admins */}
        <Route element={<ProtectedRoute />}>
          <Route path="account" element={<Account />} />
          <Route path="account/bookings" element={<MyBookings />} />
          <Route path="account/bookings/:id" element={<BookingDetail />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="account/orders" element={<MyOrders />} />
          <Route path="account/orders/:id" element={<OrderDetail />} />
          <Route path="catering" element={<CateringRequest />} />
          <Route path="account/catering" element={<MyCatering />} />
          <Route path="account/catering/:id" element={<CateringDetail />} />
          <Route path="account/reviews" element={<MyReviews />} />
        </Route>

        {/* Admins only */}
        <Route element={<AdminRoute />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="catering" element={<AdminCatering />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="rooms" element={<AdminRooms />} />
            <Route path="menu" element={<AdminMenu />} />
            <Route path="services" element={<AdminServices />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route path="hotel" element={<AdminHotel />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
