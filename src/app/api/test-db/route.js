import driver from "@/lib/cognodb";

export async function GET() {
  const session = driver.session();

  try {
    const result = await session.run(
      "RETURN 'CognoDB connected!' AS message"
    );

    return Response.json({
      success: true,
      message: result.records[0].get("message"),
    });
  } catch (error) {
    console.error(error);

    return Response.json(
      {
        success: false,
        message: "CognoDB connection failed",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}