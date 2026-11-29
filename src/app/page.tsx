import LandingPortal from "./_components/LandingPortal";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "eCupFish",
      url: "https://ecupfish-admin.vercel.app",
      logo: "https://ecupfish-admin.vercel.app/logo.png",
    },
    {
      "@type": "WebSite",
      name: "eCupFish",
      url: "https://ecupfish-admin.vercel.app",
    },
    {
      "@type": "SoftwareApplication",
      name: "eCupFish",
      operatingSystem: "ANDROID",
      applicationCategory: "ShoppingApplication",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "IDR",
      },
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <LandingPortal />
    </>
  );
}
