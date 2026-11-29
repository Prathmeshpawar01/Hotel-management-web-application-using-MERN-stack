import { Link } from 'react-router-dom';

export default function Forbidden() {
  return (
    <div className="container-page py-24 text-center">
      <p className="font-display text-7xl text-marigold-deep">403</p>
      <h1 className="mt-4 text-3xl">This page is for hotel staff</h1>
      <p className="mt-3 text-muted">Your account does not have access to this area.</p>
      <Link to="/account" className="btn btn-dark mt-8">Go to my account</Link>
    </div>
  );
}
