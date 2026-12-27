import React from "react";
import Footer from "@/components/Footer";
import { topCategories } from "../lib/getCategory";

const FooterContainer = () => {
  return (
    <div className="footer-wrapper">
      <Footer topCategories={topCategories} />
    </div>
  );
};
export default FooterContainer;
