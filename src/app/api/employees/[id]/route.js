import driver from "@/lib/cognodb";

const cleanSkillList = (skills) => {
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

export async function PUT(request, { params }) {
  const session = driver.session();

  try {
    const { id } = await params;
    const body = await request.json();

    const employeeId = String(id || "").trim();
    const name = String(body?.name || "").trim();
    const skills = cleanSkillList(body?.skills);

    if (!employeeId) {
      return Response.json(
        {
          success: false,
          message: "Employee ID is required",
        },
        { status: 400 }
      );
    }

    if (!name) {
      return Response.json(
        {
          success: false,
          message: "Employee name is required",
        },
        { status: 400 }
      );
    }

    if (!skills.length) {
      return Response.json(
        {
          success: false,
          message: "At least one skill is required",
        },
        { status: 400 }
      );
    }

    const employeeCheck = await session.run(
      `
      MATCH (e:Employee {id: $id})
      RETURN e.id AS id
      LIMIT 1
      `,
      {
        id: employeeId,
      }
    );

    if (!employeeCheck.records.length) {
      return Response.json(
        {
          success: false,
          message: "Employee not found",
        },
        { status: 404 }
      );
    }

    await session.run(
      `
      MATCH (e:Employee {id: $id})

      SET e.name = $name

      WITH e
      OPTIONAL MATCH (e)-[r:HAS_SKILL]->()
      DELETE r

      RETURN e.id AS id
      `,
      {
        id: employeeId,
        name,
      }
    );

    await session.run(
      `
      MATCH (e:Employee {id: $id})

      UNWIND $skills AS skillName

      MERGE (s:Skill {name: skillName})
      MERGE (e)-[:HAS_SKILL]->(s)

      RETURN e.id AS id
      `,
      {
        id: employeeId,
        skills,
      }
    );

    const updatedResult = await session.run(
      `
      MATCH (e:Employee {id: $id})
      OPTIONAL MATCH (e)-[:HAS_SKILL]->(s:Skill)

      RETURN
        e.id AS id,
        e.name AS name,
        collect(DISTINCT s.name) AS skills
      `,
      {
        id: employeeId,
      }
    );

    if (!updatedResult.records.length) {
      return Response.json(
        {
          success: false,
          message: "Failed to fetch updated employee",
        },
        { status: 500 }
      );
    }

    const record = updatedResult.records[0];

    const updatedSkills = cleanSkillList(
      record.get("skills")
    );

    return Response.json({
      success: true,
      message: "Employee updated successfully",
      employee: {
        id: String(record.get("id")),
        name: record.get("name"),
        skills: updatedSkills,
      },
    });
  } catch (error) {
    console.error(
      "UPDATE EMPLOYEE ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to update employee",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}

export async function DELETE(request, { params }) {
  const session = driver.session();

  try {
    const { id } = await params;
    const employeeId = String(id || "").trim();

    if (!employeeId) {
      return Response.json(
        {
          success: false,
          message: "Employee ID is required",
        },
        { status: 400 }
      );
    }

    const result = await session.run(
      `
      MATCH (e:Employee {id: $id})
      DETACH DELETE e
      RETURN count(e) AS deleted
      `,
      {
        id: employeeId,
      }
    );

    const deleted = result.records[0]
      .get("deleted")
      .toNumber();

    if (!deleted) {
      return Response.json(
        {
          success: false,
          message: "Employee not found",
        },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: "Employee deleted",
    });
  } catch (error) {
    console.error(
      "DELETE EMPLOYEE ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to delete employee",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}