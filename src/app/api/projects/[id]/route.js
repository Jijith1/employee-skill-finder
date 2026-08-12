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

const normalizeProject = (record) => ({
  id: String(record.get("id") || ""),
  name: String(record.get("name") || "").trim(),
  skills: cleanSkillList(record.get("skills") || []),
});

export async function PUT(request, { params }) {
  const session = driver.session();

  try {
    const { id } = await params;
    const projectId = String(id || "").trim();

    if (!projectId) {
      return Response.json(
        {
          success: false,
          message: "Project ID is required",
        },
        { status: 400 }
      );
    }

    const body = await request.json();

    const name = String(body?.name || "").trim();
    const skills = cleanSkillList(body?.skills);

    if (!name) {
      return Response.json(
        {
          success: false,
          message: "Project name is required",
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

    const result = await session.executeWrite(async (tx) => {
      const existing = await tx.run(
        `
        MATCH (p:Project {id: $id})
        RETURN p.id AS id
        `,
        {
          id: projectId,
        }
      );

      if (!existing.records.length) {
        return null;
      }

      await tx.run(
        `
        MATCH (p:Project {id: $id})
        SET p.name = $name
        `,
        {
          id: projectId,
          name,
        }
      );

      await tx.run(
        `
        MATCH (p:Project {id: $id})
        OPTIONAL MATCH (p)-[r:REQUIRES_SKILL]->()
        DELETE r
        `,
        {
          id: projectId,
        }
      );

      await tx.run(
        `
        MATCH (p:Project {id: $id})
        UNWIND $skills AS skillName
        MERGE (s:Skill {name: skillName})
        MERGE (p)-[:REQUIRES_SKILL]->(s)
        `,
        {
          id: projectId,
          skills,
        }
      );

      return tx.run(
        `
        MATCH (p:Project {id: $id})
        OPTIONAL MATCH (p)-[:REQUIRES_SKILL]->(skill:Skill)
        RETURN
          p.id AS id,
          p.name AS name,
          collect(DISTINCT skill.name) AS skills
        `,
        {
          id: projectId,
        }
      );
    });

    if (!result) {
      return Response.json(
        {
          success: false,
          message: "Project not found",
        },
        { status: 404 }
      );
    }

    if (!result.records.length) {
      return Response.json(
        {
          success: false,
          message: "Failed to read updated project",
        },
        { status: 500 }
      );
    }

    const project = normalizeProject(result.records[0]);

    return Response.json({
      success: true,
      message: "Project updated successfully",
      project,
    });
  } catch (error) {
    console.error("UPDATE PROJECT ERROR:", error);

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to update project",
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
    const projectId = String(id || "").trim();

    if (!projectId) {
      return Response.json(
        {
          success: false,
          message: "Project ID is required",
        },
        { status: 400 }
      );
    }

    const result = await session.executeWrite(async (tx) => {
      return tx.run(
        `
        MATCH (p:Project {id: $id})
        DETACH DELETE p
        RETURN count(p) AS deleted
        `,
        {
          id: projectId,
        }
      );
    });

    const deleted =
      result.records[0]
        ?.get("deleted")
        ?.toNumber() || 0;

    if (!deleted) {
      return Response.json(
        {
          success: false,
          message: "Project not found",
        },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: "Project deleted",
    });
  } catch (error) {
    console.error("DELETE PROJECT ERROR:", error);

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to delete project",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}