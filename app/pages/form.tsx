import "./styles/form.css"
import RegistrationForm from "../components/RegistrationForm";
import { useParams } from "react-router";
import NotFound from "./not-found";
import { Helmet } from "react-helmet-async";

export type FORMDATAPROPS = {
    id: string;
    title: string;
    inputID: string;
    seoTitle: string;
    seoDesc: string;
    keywords: string;
    inputPlaceholder: string;
    postHref: string;
    companyInput: string
}

export default function FormPage() {
    const { formID } = useParams()
    const FORMDATA: FORMDATAPROPS[] = [
        {
            id: "customer-inquiry",
            title: "Customer Inquiry Form | Reliant Housing Jaipur",
            inputID: "",
            inputPlaceholder: "Inquiry Form",
            seoTitle: "Customer Inquiry Form | Reliant Housing Jaipur",
            seoDesc:
                "Get project details, pricing, floor plans, site visit assistance, and expert guidance for your home-buying journey. ",
            keywords: "Flats in Mansarovar Jaipur,2 BHK Flats in Mansarovar,3 BHK Flats in Mansarovar,4 BHK Flats in Mansarovar,Best Property in Mansarovar,Luxury Project in Mansarovar",
            postHref: "",
            companyInput: "City Name",
        },
        {
            id: "vendor-registration",
            title: "Vendor Registration | Partner With Reliant Housing",
            inputID: "",
            inputPlaceholder: "Scope Of Work",
            seoTitle: "Vendor Registration | Partner With Reliant Housing",
            keywords: "Construction Vendor Registration,Vendor Partnership Jaipur,Real Estate Projects Jaipur,Property Development Services",
            seoDesc:
                " Register as a vendor and collaborate with Reliant Housing on residential developments, construction projects, and services.",
            postHref: "",
            companyInput: "Company Name"
        },
        {
            id: "channel-partner-registration",
            title: "Channel Partner Registration | Reliant Housing",
            inputID: "",
            inputPlaceholder: "RERA Number",
            postHref: "",
            companyInput: "Company Name",
            seoTitle: "Channel Partner Registration | Reliant Housing",
            keywords: "Real Estate Partnership Jaipur,Property Channel Partner,Residential Projects Jaipur,Real Estate Business Opportunities",
            seoDesc:
                "Become a channel partner with Reliant Housing and access exclusive opportunities across premium residential projects in Jaipur.",

        },


    ]
    const filteredData = FORMDATA.filter(item => {
        if (item.id === formID) {
            return item;
        }
    })

    const data = FORMDATA.find((item) => item.id === formID);
    if (!data) return <NotFound />;
    return <>
        <Helmet>
            <title>{data.seoTitle}</title>

            <meta name="description" content={data.seoDesc} />

            <link
                rel="canonical"
                href={`https://relianthousing.in/forms/${formID}`}
            />
            <meta name="keywords" content={data.keywords} />
            <meta name="robots" content="index, follow" />
        </Helmet>

        {
            filteredData.length > 0 ? <div className="form-container">
                <RegistrationForm {...filteredData[0]} /> </div>
                : <NotFound />
        }
    </>
}
