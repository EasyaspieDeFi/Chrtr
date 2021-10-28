import { useState } from "react";

const TimeFrame = ({ setPeriod }) => {
  const [active, setActive] = useState(2);

  return (
    <div className="mb-4 mt-12 flex items-center justify-center gap-x-1 p-1 w-min mx-auto rounded-md bg-gray-700">
      {selections.map((selection, index) => (
        <div
          className={`w-20 text-center py-2 rounded-md hover:bg-gray-800 duration-300 cursor-pointer ${
            active === index && " bg-gray-900"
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
