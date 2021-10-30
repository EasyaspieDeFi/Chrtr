import { useState } from "react";

const TimeFrame = ({ setPeriod }) => {
  const [active, setActive] = useState(1);

  return (
    <div className="timeframe-selection">
      {selections.map((selection, index) => (
        <div key={index}
          className={`timeframe-frames ${
            active === index && " active"
          }`}
          onClick={() => {
            setActive(index);
            setPeriod(selection.value);
          }}
        >
          {selection.text}
        </div>
      ))}
    </div>
  );
};

export default TimeFrame;

const selections = [
  {
    text: "5m",
    value: 300,
  },
  {
    text: "15m",
    value: 900,
  },
  {
    text: "1h",
    value: 3600,
  },
  {
    text: "4h",
    value: 14400,
  },
  {
    text: "1d",
    value: 86400,
  },
  {
    text: "1w",
    value: 604800,
  },
];
