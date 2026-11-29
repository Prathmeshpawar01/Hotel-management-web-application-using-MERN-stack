import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="font-display text-7xl text-marigold-deep">404</p>
      <h1 className="mt-4 text-3xl">This page does not exist</h1>
      <p className="mt-3 text-muted">The link may be old or mistyped. Use the menu above or go back to the home page.</p>
      <Link to="/" className="btn btn-dark mt-8">Go to home</Link>
    </div>
  );
}
