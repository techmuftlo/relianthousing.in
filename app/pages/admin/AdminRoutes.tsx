import { Routes, Route } from "react-router";
import Dashboard from "./Dashboard";
import BlogList from "./BlogList";
import BlogForm from "./BlogForm";
import BlogView from "./BlogView";
import Sidebar from "./Sidebar";
import EventForm from "./EventForm";
import EventList from "./EventList";
import ProjectList from "./ProjectList";
import ProjectForm from "./ProjectForm";
import FormResponses from "./FormResponses";
import CareerList from "./CareerList";
import ChangePassword from "./ChangePassword";
import CareerForm from "./CareerForm";

const AdminRoutes = () => {
  return (
    <div className="relative min-h-screen bg-white">

      {/* Sidebar */}
      <Sidebar />

      {/* ✅ Main Content */}
      <main className="w-full lg:pl-64">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="blogs" element={<BlogList />} />
          <Route path="create" element={<BlogForm />} />
          <Route path="edit/:id" element={<BlogForm />} />
          <Route path="view/:slug" element={<BlogView />} />
          <Route path="events" element={<EventList />} />
          <Route path="events/create" element={<EventForm />} />
          <Route path="events/edit/:id" element={<EventForm />} />
          <Route path="projects" element={<ProjectList />} />
          <Route path="projects/create" element={<ProjectForm />} />
          <Route path="projects/edit/:id" element={<ProjectForm />} />
          <Route path="enquiry" element={<FormResponses />} />
          <Route path="career" element={<CareerList />} />
          <Route path="career/create" element={<CareerForm />} />
          <Route path="career/edit/:id" element={<CareerForm />} />
          <Route
            path="change-password"
            element={
              <ChangePassword />
            }
          />
        </Routes>
      </main>
    </div>
  );
};

export default AdminRoutes;