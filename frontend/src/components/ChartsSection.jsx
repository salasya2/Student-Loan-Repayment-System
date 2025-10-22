import React, { memo } from "react";
import { ParticipationPie, ContributionsBar } from "./Charts.jsx";

const ChartsSection = memo(({ employees, participationData }) => {
  return (
    <div className="charts-grid">
      <ParticipationPie counts={participationData} />
      <ContributionsBar rows={employees} />
    </div>
  );
});

ChartsSection.displayName = 'ChartsSection';

export default ChartsSection;
