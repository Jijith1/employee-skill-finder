import driver from "@/lib/cognodb";

const cleanSkills = (skills) => {
  const items = Array.isArray(skills)
    ? skills
    : String(skills || "").split(/[,;\n]+/);

  const seen = new Set();
  const result = [];

  for (const item of items) {
    const skill = String(item || "").trim();

    if (!skill) continue;

    const key = skill.toLowerCase();

    if (seen.has(key)) continue;

    seen.add(key);
    result.push(skill);
  }

  return result;
};

export async function GET(request) {
  const session = driver.session();

  try {
    const { searchParams } = new URL(request.url);

    const limit = Math.min(
      Math.max(
        Number(searchParams.get("limit")) || 10,
        1
      ),
      50
    );

    const offset = Math.max(
      Number(searchParams.get("offset")) || 0,
      0
    );

    const result = await session.run(
      `
      MATCH (e:Employee)

      OPTIONAL MATCH
        (e)-[:HAS_SKILL]->(s:Skill)

      WITH
        e,
        collect(DISTINCT s.name) AS skills

      ORDER BY e.name ASC

      SKIP $offset
      LIMIT $limit

      RETURN
        e.id AS id,
        e.name AS name,
        skills
      `,
      {
        limit,
        offset,
      }
    );

    const employees = result.records.map((record) => ({
      id: record.get("id"),
      name: record.get("name"),
      skills: record
        .get("skills")
        .filter(Boolean),
    }));

    return Response.json({
      success: true,
      employees,
      hasMore: employees.length === limit,
    });
  } catch (error) {
    console.error(
      "GET EMPLOYEES ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to fetch employees",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}

export async function POST(request) {
  const session = driver.session();

  try {
    const body = await request.json();

    const name = String(
      body?.name || ""
    ).trim();

    const skills = cleanSkills(body?.skills);

    if (!name) {
      return Response.json(
        {
          success: false,
          message:
            "Employee name is required",
        },
        { status: 400 }
      );
    }

    if (!skills.length) {
      return Response.json(
        {
          success: false,
          message:
            "At least one skill is required",
        },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();

    await session.run(
      `
      CREATE (e:Employee {
        id: $id,
        name: $name
      })

      WITH e

      UNWIND $skills AS skillName

      MERGE (s:Skill {name: skillName})

      MERGE (e)-[:HAS_SKILL]->(s)

      RETURN e.id AS id
      `,
      {
        id,
        name,
        skills,
      }
    );

    const result = await session.run(
      `
      MATCH (e:Employee {id: $id})

      OPTIONAL MATCH
        (e)-[:HAS_SKILL]->(s:Skill)

      RETURN
        e.id AS id,
        e.name AS name,
        collect(DISTINCT s.name) AS skills
      `,
      { id }
    );

    if (!result.records.length) {
      return Response.json(
        {
          success: false,
          message:
            "Employee created but could not be retrieved",
        },
        { status: 500 }
      );
    }

    const record = result.records[0];

    return Response.json(
      {
        success: true,
        employee: {
          id: record.get("id"),
          name: record.get("name"),
          skills: record
            .get("skills")
            .filter(Boolean),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "CREATE EMPLOYEE ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to create employee",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}


export async function DELETE() {
  const session = driver.session();

  try {
    await session.run(`
      MATCH (e:Employee)
      DETACH DELETE e
    `);

    return Response.json({
      success: true,
      message: "All employees cleared",
    });
  } catch (error) {
    console.error("CLEAR ALL EMPLOYEES ERROR:", error);

    return Response.json(
      {
        success: false,
        message:
          error?.message || "Failed to clear all employees",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}