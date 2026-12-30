import http from "node:http";

const port = Number(process.env.STUDENT_INFO_PORT || 4010);

http.createServer((request, response) => {
  response.setHeader("Content-Type", "application/json");
  if (request.method === "GET" && request.url === "/api/student-info") {
    response.statusCode = 200;
    response.end(JSON.stringify({
      studentId: "demo-student",
      studentName: "HUVVAN Demo Student",
      department: "Computer Science",
      course: "Data Structures"
    }));
    return;
  }
  response.statusCode = 404;
  response.end(JSON.stringify({ error: "NOT_FOUND" }));
}).listen(port, "127.0.0.1", () => {
  console.log(`Student info HTTP server listening on http://127.0.0.1:${port}`);
});
