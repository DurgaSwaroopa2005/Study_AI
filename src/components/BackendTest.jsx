import { useEffect, useState } from "react";
import api from "../api/api";

function BackendTest() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/api/test")
      .then((res) => {
        setMessage(res.data.message);
      })
      .catch((err) => {
        console.log(err);
      });
  }, []);

  return (
    <div>
      <h2>Backend Response:</h2>
      <h3>{message}</h3>
    </div>
  );
}

export default BackendTest;