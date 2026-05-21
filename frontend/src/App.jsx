import { useState } from "react";
import { ThemeProvider } from "./context/ThemeContext";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import UploadPage from "./pages/UploadPage";
import ProcessingPage from "./pages/ProcessingPage";
import ResultPage from "./pages/ResultPage";
import ChangeDetectionPage from "./pages/ChangeDetectionPage";

export default function App() {
  // currentPage controls which page is shown
  const [currentPage, setCurrentPage] = useState("home");
  
  // Store the uploaded image info
  const [uploadedImage, setUploadedImage] = useState(null);
  
  // Store AI processing results
  const [processingResults, setProcessingResults] = useState(null);

  // Simple navigation function — passed to all pages
  const navigate = (page) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  return (
    <ThemeProvider>
      <div style={{ minHeight: "100vh", position: "relative" }}>
        {/* Navigation bar — always visible */}
        <Navbar currentPage={currentPage} navigate={navigate} />

        {/* Show different pages based on currentPage state */}
        {currentPage === "home"       && <HomePage navigate={navigate} />}
        {currentPage === "upload"     && (
          <UploadPage
            navigate={navigate}
            setUploadedImage={setUploadedImage}
            uploadedImage={uploadedImage}
          />
        )}
        {currentPage === "processing" && (
          <ProcessingPage
            navigate={navigate}
            uploadedImage={uploadedImage}
            setProcessingResults={setProcessingResults}
          />
        )}
        {currentPage === "results"    && (
          <ResultPage
            navigate={navigate}
            uploadedImage={uploadedImage}
            processingResults={processingResults}
          />
        )}
        {currentPage === "detection"  && (
          <ChangeDetectionPage navigate={navigate} />
        )}
      </div>
    </ThemeProvider>
  );
}
