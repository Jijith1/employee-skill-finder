import driver from "../lib/cognodb.js";

const employees = [
  {
    id: "emp-001",
    name: "Arun Kumar",
    skills: [
      "React",
      "Node.js",
      "MongoDB",
      "JavaScript",
      "Git",
    ],
  },
  {
    id: "emp-002",
    name: "Priya Sharma",
    skills: [
      "React",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Git",
    ],
  },
  {
    id: "emp-003",
    name: "Rahul Menon",
    skills: [
      "Node.js",
      "Express",
      "PostgreSQL",
      "Docker",
      "JavaScript",
    ],
  },
  {
    id: "emp-004",
    name: "Sneha Reddy",
    skills: [
      "Python",
      "Django",
      "PostgreSQL",
      "Docker",
      "AWS",
    ],
  },
  {
    id: "emp-005",
    name: "Vikram Singh",
    skills: [
      "React",
      "Node.js",
      "TypeScript",
      "GraphQL",
      "Docker",
    ],
  },
  {
    id: "emp-006",
    name: "Ananya Patel",
    skills: [
      "Next.js",
      "React",
      "TypeScript",
      "AWS",
      "Tailwind CSS",
    ],
  },
  {
    id: "emp-007",
    name: "Karthik Raj",
    skills: [
      "Java",
      "Spring Boot",
      "PostgreSQL",
      "Docker",
      "AWS",
    ],
  },
  {
    id: "emp-008",
    name: "Meera Nair",
    skills: [
      "React",
      "JavaScript",
      "Node.js",
      "MongoDB",
      "Jest",
    ],
  },
];

const projects = [
  {
    id: "project-001",
    name: "E-Commerce Platform",
    skills: [
      "React",
      "Node.js",
      "MongoDB",
      "Docker",
    ],
  },
  {
    id: "project-002",
    name: "Customer Analytics Dashboard",
    skills: [
      "Next.js",
      "TypeScript",
      "React",
      "AWS",
    ],
  },
  {
    id: "project-003",
    name: "Payment Service",
    skills: [
      "Node.js",
      "Express",
      "PostgreSQL",
      "Docker",
    ],
  },
  {
    id: "project-004",
    name: "Internal HR Portal",
    skills: [
      "React",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
    ],
  },
  {
    id: "project-005",
    name: "Cloud Migration Platform",
    skills: [
      "AWS",
      "Docker",
      "Node.js",
      "PostgreSQL",
    ],
  },
];

const assignments = [
  {
    employeeId: "emp-001",
    projectId: "project-001",
  },
  {
    employeeId: "emp-005",
    projectId: "project-002",
  },
  {
    employeeId: "emp-003",
    projectId: "project-003",
  },
  {
    employeeId: "emp-002",
    projectId: "project-004",
  },
  {
    employeeId: "emp-007",
    projectId: "project-005",
  },
];

async function seed() {
  const session = driver.session();

  try {
    console.log("Clearing existing data...");

    await session.executeWrite((tx) =>
      tx.run(`
        MATCH (n)
        WHERE n:Employee
           OR n:Project
           OR n:Skill
        DETACH DELETE n
      `)
    );

    console.log("Creating employees...");

    await session.executeWrite((tx) =>
      tx.run(
        `
        UNWIND $employees AS employee

        CREATE (e:Employee {
          id: employee.id,
          name: employee.name
        })

        WITH e, employee

        UNWIND employee.skills AS skillName

        MERGE (s:Skill {
          name: skillName
        })

        MERGE (e)-[:HAS_SKILL]->(s)
        `,
        {
          employees,
        }
      )
    );

    console.log("Creating projects...");

    await session.executeWrite((tx) =>
      tx.run(
        `
        UNWIND $projects AS project

        CREATE (p:Project {
          id: project.id,
          name: project.name
        })

        WITH p, project

        UNWIND project.skills AS skillName

        MERGE (s:Skill {
          name: skillName
        })

        MERGE (p)-[:REQUIRES_SKILL]->(s)
        `,
        {
          projects,
        }
      )
    );

    console.log("Creating assignments...");

    await session.executeWrite((tx) =>
      tx.run(
        `
        UNWIND $assignments AS assignment

        MATCH (e:Employee {
          id: assignment.employeeId
        })

        MATCH (p:Project {
          id: assignment.projectId
        })

        MERGE (e)-[:ASSIGNED_TO]->(p)
        `,
        {
          assignments,
        }
      )
    );

    const employeeResult = await session.run(`
      MATCH (e:Employee)
      RETURN count(e) AS count
    `);

    const projectResult = await session.run(`
      MATCH (p:Project)
      RETURN count(p) AS count
    `);

    const skillResult = await session.run(`
      MATCH (s:Skill)
      RETURN count(s) AS count
    `);

    const assignmentResult = await session.run(`
      MATCH ()-[r:ASSIGNED_TO]->()
      RETURN count(r) AS count
    `);

    console.log(
      `Employees: ${employeeResult.records[0]
        .get("count")
        .toNumber()}`
    );

    console.log(
      `Projects: ${projectResult.records[0]
        .get("count")
        .toNumber()}`
    );

    console.log(
      `Skills: ${skillResult.records[0]
        .get("count")
        .toNumber()}`
    );

    console.log(
      `Assignments: ${assignmentResult.records[0]
        .get("count")
        .toNumber()}`
    );

    console.log("Seed completed successfully.");
  } catch (error) {
    console.error("SEED ERROR:", error);
    process.exitCode = 1;
  } finally {
    await session.close();
    await driver.close();
  }
}

seed();