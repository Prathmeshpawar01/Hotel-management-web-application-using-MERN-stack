import useFetch from '../hooks/useFetch';
import { getServices } from '../api/serviceApi';
import AsyncContent from '../components/common/AsyncContent';
import PageHeader from '../components/common/PageHeader';
import ServiceCard from '../components/services/ServiceCard';

export default function Services() {
  const services = useFetch(getServices, []);

  return (
    <>
      <PageHeader
        title="Services and facilities"
        intro="What is available during your stay. Select a service for hours and details."
        image="https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1600&q=70"
      />
      <section className="section">
        <div className="container-page">
          <AsyncContent
            loading={services.loading}
            loadingLabel="Loading services…"
            error={services.error}
            onRetry={services.reload}
            isEmpty={services.data?.length === 0}
            empty={{ title: 'No services listed yet', message: 'Contact the front desk to ask about facilities.' }}
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.data?.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          </AsyncContent>
        </div>
      </section>
    </>
  );
}
